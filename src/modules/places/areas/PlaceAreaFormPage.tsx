/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the place area form page for the places areas.
 */
import { Formik, Form, Field } from 'formik';
import { MapPinned } from 'lucide-react';
import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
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
  emptyPlaceAreaForm,
  placeAreaApi,
  placeRouteApi,
  type PlaceAreaFormValues,
  type PlaceAreaRecord,
  type PlaceRouteRecord,
} from '../../../services/placeService';
import { PLACE_COL } from '../placeHierarchyFields';
import { usePlaceFormRecord } from '../usePlaceFormRecord';

const LIST_PATH = '/places/areas';

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  routeId: Yup.string().required('Route is required'),
  areaName: Yup.string().trim().required('Area name is required').max(150),
  pincode: Yup.string()
    .trim()
    .matches(/^\d{6}$/, { message: 'Pincode must be 6 digits', excludeEmptyString: true }),
  description: Yup.string().trim().max(500),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: PlaceAreaRecord): PlaceAreaFormValues => ({
  areaCode: record.areaCode ?? '',
  areaName: record.areaName ?? '',
  pincode: record.pincode ?? '',
  description: record.description ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  countryId: record.countryId ? String(record.countryId) : '',
  stateId: record.stateId ? String(record.stateId) : '',
  districtId: record.districtId ? String(record.districtId) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  routeId: record.routeId ? String(record.routeId) : '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the PlaceAreaFormPage type.
*/
export default function PlaceAreaFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    placeAreaApi.get,
    'area'
  );
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [routes, setRoutes] = useState<PlaceRouteRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const title = readOnly ? 'View Area' : isEdit ? 'Edit Area' : 'Add Area';

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  useEffect(() => {
    if (record?.branchId) setBranchId(String(record.branchId));
  }, [record]);

  useEffect(() => {
    if (!branchId) {
      setRoutes([]);
      return;
    }
    void placeRouteApi
      .list({
        page: 1,
        pageSize: 100,
        status: 'Active',
        branchId: Number(branchId),
        includeNullBranch: true,
      })
      .then((result) => setRoutes(result.data ?? []))
      .catch(() => setRoutes([]));
  }, [branchId]);

  const initialValues = useMemo(
    () => (record ? recordToForm(record) : emptyPlaceAreaForm()),
    [record]
  );

  return (
    <MasterFormShell
      icon={<MapPinned size={18} />}
      title={title}
      subtitle="Areas covered by a branch route."
      listPath={LIST_PATH}
      listLabel="Areas"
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
                areaCode: values.areaCode.trim() || null,
                areaName: values.areaName.trim(),
                pincode: values.pincode.trim() || null,
                description: values.description.trim() || null,
                branchId: Number(values.branchId),
                routeId: Number(values.routeId),
                status: values.status || 'Active',
              };
              if (isEdit && recordId) await placeAreaApi.update(recordId, payload);
              else await placeAreaApi.create(payload);
              navigate(LIST_PATH, {
                state: { flash: `Area ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save area.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, setFieldValue }) => (
            <Form noValidate>
              <MasterSection icon={<MapPinned size={15} />} title="Area Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className={PLACE_COL}>
                      <ReqLabel htmlFor="areaCode">Area Code</ReqLabel>
                      <Field id="areaCode" name="areaCode" className="form-control" disabled />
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
                      onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                        void setFieldValue('branchId', event.target.value);
                        void setFieldValue('routeId', '');
                        setBranchId(event.target.value);
                      }}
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
                    <ReqLabel required htmlFor="routeId">
                      Route
                    </ReqLabel>
                    <Field
                      as="select"
                      id="routeId"
                      name="routeId"
                      className="form-select"
                      disabled={readOnly || !branchId}
                    >
                      <option value="">{branchId ? 'Select route' : 'Select branch first'}</option>
                      {routes.map((route) => (
                        <option key={route.routeId} value={String(route.routeId)}>
                          {route.routeName}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="routeId" />
                  </div>
                  <div className={PLACE_COL}>
                    <ReqLabel required htmlFor="areaName">
                      Area Name
                    </ReqLabel>
                    <Field
                      id="areaName"
                      name="areaName"
                      className="form-control"
                      placeholder="e.g. Anna Nagar"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="areaName" />
                  </div>
                  <div className={PLACE_COL}>
                    <ReqLabel htmlFor="pincode">Pincode</ReqLabel>
                    <Field
                      id="pincode"
                      name="pincode"
                      inputMode="numeric"
                      maxLength={6}
                      className="form-control"
                      placeholder="e.g. 600040"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="pincode" />
                  </div>
                  <div className="col-12">
                    <ReqLabel htmlFor="description">Description</ReqLabel>
                    <Field
                      as="textarea"
                      id="description"
                      name="description"
                      rows={2}
                      className="form-control"
                      placeholder="Optional notes about this area"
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
                saveLabel={isEdit ? 'Update Area' : 'Save Area'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
