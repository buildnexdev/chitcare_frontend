/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place route form page for the places routes.
 */
import { Formik, Form, Field } from 'formik';
import { Route } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  emptyPlaceRouteForm,
  placeRouteApi,
  type PlaceRouteFormValues,
  type PlaceRouteRecord,
} from '../../../services/placeService';
import { PLACE_COL } from '../placeHierarchyFields';
import { usePlaceFormRecord } from '../usePlaceFormRecord';

const LIST_PATH = '/places/routes';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  routeName: Yup.string().trim().required('Route name is required').max(150),
  description: Yup.string().trim().max(500),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: PlaceRouteRecord): PlaceRouteFormValues => ({
  routeCode: record.routeCode ?? '',
  routeName: record.routeName ?? '',
  description: record.description ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  countryId: record.countryId ? String(record.countryId) : '',
  stateId: record.stateId ? String(record.stateId) : '',
  districtId: record.districtId ? String(record.districtId) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the PlaceRouteFormPage type.
*/
export default function PlaceRouteFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    placeRouteApi.get,
    'route'
  );
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const title = readOnly ? 'View Route' : isEdit ? 'Edit Route' : 'Add Route';

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceRouteForm()),
    [record]
  );

  return (
    <MasterFormShell
      icon={<Route size={18} />}
      title={title}
      subtitle="Collection routes assigned to a branch."
      listPath={LIST_PATH}
      listLabel="Routes"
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
                routeCode: values.routeCode.trim() || null,
                routeName: values.routeName.trim(),
                description: values.description.trim() || null,
                branchId: Number(values.branchId),
                status: values.status || 'Active',
              };
              if (isEdit && recordId) await placeRouteApi.update(recordId, payload);
              else await placeRouteApi.create(payload);
              navigate(LIST_PATH, {
                state: { flash: `Route ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save route.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status }) => (
            <Form noValidate>
              <MasterSection icon={<Route size={15} />} title="Route Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className={PLACE_COL}>
                      <ReqLabel htmlFor="routeCode">Route Code</ReqLabel>
                      <Field id="routeCode" name="routeCode" className="form-control" disabled />
                    </div>
                  ) : null}
                  <div className={PLACE_COL}>
                    <ReqLabel required htmlFor="branchId">
                      Branch
                    </ReqLabel>
                    <Field
                      as="select"
                      id="branchId"
                      name="branchId"
                      className="form-select"
                      disabled={readOnly}
                    >
                      <option value="">Select branch</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={String(branch.branchID)}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="branchId" />
                  </div>
                  <div className={PLACE_COL}>
                    <ReqLabel required htmlFor="routeName">
                      Route Name
                    </ReqLabel>
                    <Field
                      id="routeName"
                      name="routeName"
                      className="form-control"
                      placeholder="e.g. Gandhi Nagar"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="routeName" />
                  </div>
                  <div className="col-12">
                    <ReqLabel htmlFor="description">Description</ReqLabel>
                    <Field
                      as="textarea"
                      id="description"
                      name="description"
                      rows={2}
                      className="form-control"
                      placeholder="Optional notes about this route"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="description" />
                  </div>
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Route' : 'Save Route'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
