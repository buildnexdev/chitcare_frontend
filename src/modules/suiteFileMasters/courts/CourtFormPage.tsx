/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Court entry matched to Chit Group Entry.
 */
import { Formik, Form, Field } from 'formik';
import { Gavel } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../../components/ui';
import api from '../../../services/apiClient';
import { getApiMessage, unwrapApiData } from '../../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import {
  courtApi,
  emptyCourtForm,
  type CourtFormValues,
  type CourtRecord,
} from '../../../services/courtService';
import '../../../styles/chit-group-entry.css';
import '../../../styles/legal-entry.css';
import { EntryError, EntryRow, LegalEntryActions } from '../legalEntry';

const LIST_PATH = '/suite-file-masters/courts';

type PlaceCityOption = { cityId: number; cityName: string };

const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  courtName: Yup.string().trim().required('Court name is required').max(150),
  courtShort: Yup.string().trim().required('Court short name is required').max(50),
  cityName: Yup.string().trim().required('City is required').max(100),
});

const recordToForm = (record: CourtRecord): CourtFormValues => ({
  courtCode: record.courtCode ?? '',
  courtName: record.courtName ?? '',
  courtShort: record.courtShort ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  cityName: record.cityName ?? '',
  status: record.status ?? 'Active',
});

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

  if (isEdit && loadingRecord) {
    return (
      <div className="cg-entry-page legal-entry-page">
        <div className="legal-entry-state">
          <LoadingSpinner label="Loading court…" size="sm" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page legal-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
      </div>
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page">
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
          <Form className="cg-entry-form" noValidate>
            <div className="entry-titlebar">
              <h2 className="cg-entry-title">
                <span className="cg-entry-title-line" aria-hidden="true" />
                <Gavel size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
              </h2>
              <EntryUniqueCode
                entity="court"
                label="Court Code"
                value={record?.courtCode}
                recordId={courtId}
              />
            </div>

            {status ? <div className="cg-entry-alert">{status}</div> : null}

            <section>
              <h3 className="cg-entry-section-head">
                <Gavel size={15} aria-hidden="true" />
                Court Details
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <EntryRow label="Branch" required>
                    <Field as="select" name="branchId" disabled={readOnly}>
                      <option value="">Select branch</option>
                      {branches.map((branch) => (
                        <option key={branch.branchID} value={String(branch.branchID)}>
                          {branch.branchName}
                        </option>
                      ))}
                    </Field>
                    <EntryError name="branchId" />
                  </EntryRow>
                  <EntryRow label="Court Name" required>
                    <Field name="courtName" type="text" placeholder="e.g. High Court" disabled={readOnly} />
                    <EntryError name="courtName" />
                  </EntryRow>
                </div>
                <div className="cg-entry-col">
                  <EntryRow label="Short Name" required>
                    <Field name="courtShort" type="text" placeholder="e.g. HC" disabled={readOnly} />
                    <EntryError name="courtShort" />
                  </EntryRow>
                  <EntryRow label="City" required>
                    {cityDropdown ? (
                      <Field
                        as="select"
                        name="cityId"
                        disabled={readOnly}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          void setFieldValue('cityId', event.target.value);
                          const match = cities.find((city) => String(city.cityId) === event.target.value);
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
                      <Field name="cityName" type="text" placeholder="City name" disabled={readOnly} />
                    )}
                    <EntryError name="cityName" />
                  </EntryRow>
                </div>
              </div>
            </section>

            <LegalEntryActions readOnly={readOnly} submitting={isSubmitting} listPath={LIST_PATH} />
          </Form>
        )}
      </Formik>
    </div>
  );
}
