/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the city form page for the places cities.
 */
import { Formik, Form, Field } from 'formik';
import { Building2 } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  emptyPlaceCityForm,
  placeCityApi,
  type PlaceCityFormValues,
  type PlaceCityRecord,
} from '../../../services/placeService';
import { PLACE_COL, PlaceHierarchyFields } from '../placeHierarchyFields';
import { usePlaceFormRecord } from '../usePlaceFormRecord';

const LIST_PATH = '/places/cities';

const schema = Yup.object({
  countryId: Yup.string().required('Country is required'),
  stateId: Yup.string().required('State is required'),
  districtId: Yup.string().required('District is required'),
  cityName: Yup.string().trim().required('City name is required').max(150),
  cityShortCode: Yup.string().trim().max(20),
  pincode: Yup.string()
    .trim()
    .matches(/^\d{6}$/, { message: 'Pincode must be 6 digits', excludeEmptyString: true }),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: PlaceCityRecord): PlaceCityFormValues => ({
  cityCode: record.cityCode ?? '',
  cityName: record.cityName ?? '',
  cityShortCode: record.cityShortCode ?? '',
  pincode: record.pincode ?? '',
  countryId: record.countryId ? String(record.countryId) : '',
  stateId: record.stateId ? String(record.stateId) : '',
  districtId: record.districtId ? String(record.districtId) : '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the CityFormPage type.
*/
export default function CityFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    placeCityApi.get,
    'city'
  );
  const title = readOnly ? 'View City' : isEdit ? 'Edit City' : 'Add City';

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceCityForm()),
    [record]
  );

  return (
    <MasterFormShell
      icon={<Building2 size={18} />}
      title={title}
      subtitle="Cities grouped under a country, state and district."
      listPath={LIST_PATH}
      listLabel="Cities"
    >
      <MasterFormState loading={loading} error={error} />
      {!loading && !error ? (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            try {
              const payload = {
                cityCode: values.cityCode.trim() || null,
                cityName: values.cityName.trim(),
                cityShortCode: values.cityShortCode.trim() || null,
                pincode: values.pincode.trim() || null,
                countryId: Number(values.countryId),
                stateId: Number(values.stateId),
                districtId: Number(values.districtId),
                status: values.status || 'Active',
              };
              if (isEdit && recordId) await placeCityApi.update(recordId, payload);
              else await placeCityApi.create(payload);
              navigate(LIST_PATH, {
                state: { flash: `City ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save city.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, setFieldValue }) => (
            <Form noValidate>
              <MasterSection icon={<Building2 size={15} />} title="City Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className={PLACE_COL}>
                      <ReqLabel htmlFor="cityCode">City Code</ReqLabel>
                      <Field id="cityCode" name="cityCode" className="form-control" disabled />
                    </div>
                  ) : null}
                  <PlaceHierarchyFields
                    level="city"
                    initial={{
                      countryId: initialValues.countryId,
                      stateId: initialValues.stateId,
                      districtId: initialValues.districtId,
                      cityId: '',
                    }}
                    setFieldValue={(field, value) => void setFieldValue(field, value)}
                    readOnly={readOnly}
                  />
                  <div className={PLACE_COL}>
                    <ReqLabel required htmlFor="cityName">
                      City Name
                    </ReqLabel>
                    <Field
                      id="cityName"
                      name="cityName"
                      className="form-control"
                      placeholder="e.g. Chennai"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="cityName" />
                  </div>
                  <div className={PLACE_COL}>
                    <ReqLabel htmlFor="cityShortCode">Short Code</ReqLabel>
                    <Field
                      id="cityShortCode"
                      name="cityShortCode"
                      className="form-control"
                      placeholder="e.g. CHN"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="cityShortCode" />
                  </div>
                  <div className={PLACE_COL}>
                    <ReqLabel htmlFor="pincode">Pincode</ReqLabel>
                    <Field
                      id="pincode"
                      name="pincode"
                      inputMode="numeric"
                      maxLength={6}
                      className="form-control"
                      placeholder="e.g. 600001"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="pincode" />
                  </div>
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update City' : 'Save City'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
