/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the court form page for the suite file masters courts.
 */
import { Formik, Form, Field } from 'formik';
import { Gavel } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../../components/masters/MasterForm';
import api from '../../../services/apiClient';
import { getApiMessage, unwrapApiData } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  courtApi,
  emptyCourtForm,
  type CourtFormValues,
  type CourtRecord,
} from '../../../services/courtService';

const LIST_PATH = '/suite-file-masters/courts';

/*
 * This function is used to define the PlaceCityOption type.
*/
type PlaceCityOption = { cityId: number; cityName: string };

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  courtName: Yup.string().trim().required('Court name is required').max(150),
  courtShort: Yup.string().trim().required('Court short name is required').max(50),
  cityName: Yup.string().trim().required('City is required').max(100),
});

/*
 * This function is used to define the recordToForm type.
*/
const recordToForm = (record: CourtRecord): CourtFormValues => ({
  courtCode: record.courtCode ?? '',
  courtName: record.courtName ?? '',
  courtShort: record.courtShort ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  cityName: record.cityName ?? '',
  status: record.status ?? 'Active',
});

/*
 * This function is used to define the CourtFormPage type.
*/
export default function CourtFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1' || location.pathname.endsWith('/view');
  const courtId = id ? Number(id) : null;
  const isEdit = courtId !== null && !Number.isNaN(courtId);

  const [record, setRecord] = useState<CourtRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [cities, setCities] = useState<PlaceCityOption[]>([]);
  const [cityDropdown, setCityDropdown] = useState(false);

  const title = readOnly ? 'View Court' : isEdit ? 'Edit Court' : 'Add Court';

  const loadLookups = useCallback(async () => {
    try {
      const result = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(result.data);
    } catch {
      setBranches([]);
    }
    try {
      const response = await api.get('/places/cities', {
        params: { page: 1, pageSize: 500, status: 'Active' },
      });
      const payload = unwrapApiData<{ data: PlaceCityOption[] }>(response.data);
      setCities(payload.data ?? []);
      setCityDropdown(true);
    } catch {
      setCities([]);
      setCityDropdown(false);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || courtId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await courtApi.get(courtId);
        if (!cancelled) setRecord(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load court.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [courtId, isEdit]);

  const initialValues = useMemo((): CourtFormValues => {
    if (!record) return emptyCourtForm();
    const values = recordToForm(record);
    if (!values.cityId && values.cityName) {
      const name = values.cityName.trim().toLowerCase();
      const match = cities.find((city) => city.cityName.trim().toLowerCase() === name);
      if (match) values.cityId = String(match.cityId);
    }
    return values;
  }, [record, cities]);

  return (
    <MasterFormShell
      icon={<Gavel size={18} />}
      title={title}
      subtitle="Courts where the chit company files suits against subscribers."
      listPath={LIST_PATH}
      listLabel="Courts"
    >
      <MasterFormState loading={isEdit && loadingRecord} error={loadError} />
      {!(isEdit && loadingRecord) && !loadError ? (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
            try {
              const selectedCity = cities.find((city) => String(city.cityId) === values.cityId);
              const cityName = (
                cityDropdown ? selectedCity?.cityName ?? values.cityName : values.cityName
              ).trim();
              const payload = {
                courtCode: values.courtCode.trim() || null,
                courtName: values.courtName.trim(),
                courtShort: values.courtShort.trim(),
                branchId: Number(values.branchId),
                cityId: values.cityId ? Number(values.cityId) : null,
                cityName: cityName || null,
                status: values.status || 'Active',
              };
              if (isEdit && courtId) {
                await courtApi.update(courtId, payload);
              } else {
                await courtApi.create(payload);
              }
              navigate(LIST_PATH, {
                state: { flash: `Court ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save court.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ isSubmitting, status, setFieldValue }) => (
            <Form noValidate>
              <MasterSection icon={<Gavel size={15} />} title="Court Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className="col-12 col-md-6 col-lg-4">
                      <ReqLabel htmlFor="courtCode">Court Code</ReqLabel>
                      <Field id="courtCode" name="courtCode" className="form-control" disabled />
                    </div>
                  ) : null}
                  <div className="col-12 col-md-6 col-lg-4">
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
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="courtName">
                      Court Name
                    </ReqLabel>
                    <Field
                      id="courtName"
                      name="courtName"
                      className="form-control"
                      placeholder="e.g. High Court"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="courtName" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="courtShort">
                      Short Name
                    </ReqLabel>
                    <Field
                      id="courtShort"
                      name="courtShort"
                      className="form-control"
                      placeholder="e.g. HC"
                      disabled={readOnly}
                    />
                    <MasterFieldError name="courtShort" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="cityId">
                      City
                    </ReqLabel>
                    {cityDropdown ? (
                      <Field
                        as="select"
                        id="cityId"
                        name="cityId"
                        className="form-select"
                        disabled={readOnly}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('cityId', event.target.value);
                          const match = cities.find(
                            (city) => String(city.cityId) === event.target.value
                          );
                          void setFieldValue('cityName', match?.cityName ?? '');
                        }}
                      >
                        <option value="">Select city</option>
                        {cities.map((city) => (
                          <option key={city.cityId} value={String(city.cityId)}>
                            {city.cityName}
                          </option>
                        ))}
                      </Field>
                    ) : (
                      <Field
                        id="cityId"
                        name="cityName"
                        className="form-control"
                        placeholder="City name"
                        disabled={readOnly}
                      />
                    )}
                    <MasterFieldError name="cityName" />
                  </div>
                </div>
              </MasterSection>
              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Court' : 'Save Court'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
