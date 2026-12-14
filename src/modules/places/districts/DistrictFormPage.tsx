/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the district form page for the places districts.
 */
import { Formik, Form, Field } from 'formik';
import { Building } from 'lucide-react';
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
  emptyPlaceDistrictForm,
  placeDistrictApi,
  type PlaceDistrictFormValues,
  type PlaceDistrictRecord,
} from '../../../services/placeService';
import { PLACE_COL, PlaceHierarchyFields } from '../placeHierarchyFields';
import { usePlaceFormRecord } from '../usePlaceFormRecord';

const LIST_PATH = '/places/districts';

const schema = Yup.object({
  countryId: Yup.string().required('Country is required'),
  stateId: Yup.string().required('State is required'),
  districtName: Yup.string().trim().required('District name is required').max(150),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: PlaceDistrictRecord): PlaceDistrictFormValues => ({
  districtCode: record.districtCode ?? '',
  districtName: record.districtName ?? '',
  countryId: record.countryId ? String(record.countryId) : '',
  stateId: record.stateId ? String(record.stateId) : '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the DistrictFormPage type.
*/
export default function DistrictFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    placeDistrictApi.get,
    'district'
  );
  const title = readOnly ? 'View District' : isEdit ? 'Edit District' : 'Add District';

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceDistrictForm()),
    [record]
  );

  return (
    <MasterFormShell
      icon={<Building size={18} />}
      title={title}
      subtitle="Districts grouped under a country and state."
      listPath={LIST_PATH}
      listLabel="Districts"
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
                districtCode: values.districtCode.trim() || null,
                districtName: values.districtName.trim(),
                countryId: Number(values.countryId),
                stateId: Number(values.stateId),
                status: values.status || 'Active',
              };
              if (isEdit && recordId) await placeDistrictApi.update(recordId, payload);
              else await placeDistrictApi.create(payload);
              navigate(LIST_PATH, {
                state: { flash: `District ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save district.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, setFieldValue }) => (
            <Form noValidate>
              <MasterSection icon={<Building size={15} />} title="District Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className={PLACE_COL}>
                      <ReqLabel htmlFor="districtCode">District Code</ReqLabel>
                      <Field
                        id="districtCode"
                        name="districtCode"
                        className="form-control"
                        disabled
                      />
                    </div>
                  ) : null}
                  <PlaceHierarchyFields
                    level="district"
                    initial={{
                      countryId: initialValues.countryId,
                      stateId: initialValues.stateId,
                      districtId: '',
                      cityId: '',
                    }}
                    setFieldValue={(field, value) => void setFieldValue(field, value)}
                    readOnly={readOnly}
                  />
                  <div className={PLACE_COL}>
                    <ReqLabel required htmlFor="districtName">
                      District Name
                    </ReqLabel>
                    <Field
                      id="districtName"
                      name="districtName"
                      className="form-control"
                      placeholder="e.g. Chennai"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="districtName" />
                  </div>
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update District' : 'Save District'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
