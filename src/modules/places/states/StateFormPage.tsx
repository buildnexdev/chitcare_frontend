/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the state form page for the places states.
 */
import { Formik, Form, Field } from 'formik';
import { Map } from 'lucide-react';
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
  emptyPlaceStateForm,
  placeStateApi,
  type PlaceStateFormValues,
  type PlaceStateRecord,
} from '../../../services/placeService';
import { PLACE_COL, PlaceHierarchyFields } from '../placeHierarchyFields';
import { usePlaceFormRecord } from '../usePlaceFormRecord';

const LIST_PATH = '/places/states';

const schema = Yup.object({
  countryId: Yup.string().required('Country is required'),
  stateName: Yup.string().trim().required('State name is required').max(150),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: PlaceStateRecord): PlaceStateFormValues => ({
  stateCode: record.stateCode ?? '',
  stateName: record.stateName ?? '',
  countryId: record.countryId ? String(record.countryId) : '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the StateFormPage type.
*/
export default function StateFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    placeStateApi.get,
    'state'
  );
  const title = readOnly ? 'View State' : isEdit ? 'Edit State' : 'Add State';

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceStateForm()),
    [record]
  );

  return (
    <MasterFormShell
      icon={<Map size={18} />}
      title={title}
      subtitle="States grouped under a country."
      listPath={LIST_PATH}
      listLabel="States"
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
                stateCode: values.stateCode.trim() || null,
                stateName: values.stateName.trim(),
                countryId: Number(values.countryId),
                status: values.status || 'Active',
              };
              if (isEdit && recordId) await placeStateApi.update(recordId, payload);
              else await placeStateApi.create(payload);
              navigate(LIST_PATH, {
                state: { flash: `State ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save state.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, setFieldValue }) => (
            <Form noValidate>
              <MasterSection icon={<Map size={15} />} title="State Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className={PLACE_COL}>
                      <ReqLabel htmlFor="stateCode">State Code</ReqLabel>
                      <Field id="stateCode" name="stateCode" className="form-control" disabled />
                    </div>
                  ) : null}
                  <PlaceHierarchyFields
                    level="state"
                    initial={{
                      countryId: initialValues.countryId,
                      stateId: '',
                      districtId: '',
                      cityId: '',
                    }}
                    setFieldValue={(field, value) => void setFieldValue(field, value)}
                    readOnly={readOnly}
                  />
                  <div className={PLACE_COL}>
                    <ReqLabel required htmlFor="stateName">
                      State Name
                    </ReqLabel>
                    <Field
                      id="stateName"
                      name="stateName"
                      className="form-control"
                      placeholder="e.g. Tamil Nadu"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="stateName" />
                  </div>
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update State' : 'Save State'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
