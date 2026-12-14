/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the country form page for the places countries.
 */
import { Formik, Form, Field } from 'formik';
import { Globe2 } from 'lucide-react';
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
  emptyPlaceCountryForm,
  placeCountryApi,
  type PlaceCountryFormValues,
  type PlaceCountryRecord,
} from '../../../services/placeService';
import { PLACE_COL } from '../placeHierarchyFields';
import { usePlaceFormRecord } from '../usePlaceFormRecord';

const LIST_PATH = '/places/countries';

const schema = Yup.object({
  countryName: Yup.string().trim().required('Country name is required').max(150),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: PlaceCountryRecord): PlaceCountryFormValues => ({
  countryCode: record.countryCode ?? '',
  countryName: record.countryName ?? '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the CountryFormPage type.
*/
export default function CountryFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    placeCountryApi.get,
    'country'
  );
  const title = readOnly ? 'View Country' : isEdit ? 'Edit Country' : 'Add Country';

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceCountryForm()),
    [record]
  );

  return (
    <MasterFormShell
      icon={<Globe2 size={18} />}
      title={title}
      subtitle="Countries used in the place hierarchy and branch addresses."
      listPath={LIST_PATH}
      listLabel="Countries"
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
                countryCode: values.countryCode.trim() || null,
                countryName: values.countryName.trim(),
                status: values.status || 'Active',
              };
              if (isEdit && recordId) await placeCountryApi.update(recordId, payload);
              else await placeCountryApi.create(payload);
              navigate(LIST_PATH, {
                state: { flash: `Country ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save country.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status }) => (
            <Form noValidate>
              <MasterSection icon={<Globe2 size={15} />} title="Country Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className={PLACE_COL}>
                      <ReqLabel htmlFor="countryCode">Country Code</ReqLabel>
                      <Field id="countryCode" name="countryCode" className="form-control" disabled />
                    </div>
                  ) : null}
                  <div className={PLACE_COL}>
                    <ReqLabel required htmlFor="countryName">
                      Country Name
                    </ReqLabel>
                    <Field
                      id="countryName"
                      name="countryName"
                      className="form-control"
                      placeholder="e.g. India"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="countryName" />
                  </div>
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Country' : 'Save Country'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
