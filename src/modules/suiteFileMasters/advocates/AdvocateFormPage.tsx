/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 23/12/2026
 * @description Advocate entry matched to Chit Group Entry.
 */
import { Formik, Form, Field } from 'formik';
import { MapPin, Phone, Scale, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../../components/layout/EntryUniqueCode';
import { LoadingSpinner } from '../../../components/ui';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  advocateApi,
  emptyAdvocateForm,
  type AdvocateFormValues,
  type AdvocateRecord,
} from '../../../services/advocateService';
import { branchApi, type BranchRecord } from '../../../services/branchService';
import '../../../styles/chit-group-entry.css';
import '../../../styles/legal-entry.css';
import { DateField, EntryError, EntryRow, LegalEntryActions } from '../legalEntry';

const LIST_PATH = '/suite-file-masters/advocates';

/* Advocate schema */     
const schema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  advocateName: Yup.string().trim().required('Advocate name is required').max(150),
  advocateShort: Yup.string().trim().required('Short name is required').max(50),
  appointmentDate: Yup.string().required('Appointment date is required'),
  mobile: Yup.string()
    .trim()
    .matches(/^[0-9+\-\s]{6,15}$/, { message: 'Enter a valid mobile number', excludeEmptyString: true }),
  email: Yup.string().trim().email('Enter a valid email').max(150).nullable(),
});

const recordToForm = (record: AdvocateRecord): AdvocateFormValues => ({
  advocateCode: record.advocateCode ?? '',
  advocateName: record.advocateName ?? '',
  advocateShort: record.advocateShort ?? '',
  branchId: record.branchId ? String(record.branchId) : '',
  appointmentDate: record.appointmentDate ? String(record.appointmentDate).slice(0, 10) : '',
  cityId: record.cityId ? String(record.cityId) : '',
  cityName: record.cityName ?? '',
  address1: record.address1 ?? record.address ?? '',
  address2: record.address2 ?? '',
  address3: record.address3 ?? '',
  phoneOff1: record.phoneOff1 ?? '',
  phoneOff2: record.phoneOff2 ?? '',
  phoneRes1: record.phoneRes1 ?? '',
  phoneRes2: record.phoneRes2 ?? '',
  mobile: record.mobile ?? '',
  email: record.email ?? '',
  status: record.status ?? 'Active',
});

function TextField({
  name,
  label,
  required,
  readOnly,
  type = 'text',
  placeholder,
}: {
  name: keyof AdvocateFormValues;
  label: string;
  required?: boolean;
  readOnly: boolean;
  type?: string;
  placeholder?: string;
}) {
  return (
    <EntryRow label={label} required={required}>
      <Field name={name} type={type} placeholder={placeholder} disabled={readOnly} />
      <EntryError name={name} />
    </EntryRow>
  );
}

export default function AdvocateFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const readOnly = searchParams.get('view') === '1' || location.pathname.endsWith('/view');
  const advocateId = id ? Number(id) : null;
  const isEdit = advocateId !== null && !Number.isNaN(advocateId);

  const [record, setRecord] = useState<AdvocateRecord | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);

  const title = readOnly ? 'View Advocate' : isEdit ? 'Edit Advocate' : 'Add Advocate';

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => setBranches(result.data ?? []))
      .catch(() => setBranches([]));
  }, []);

  useEffect(() => {
    if (!isEdit || advocateId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void advocateApi
      .get(advocateId)
      .then((data) => {
        if (!cancelled) setRecord(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load advocate.'));
      })
      .finally(() => {
        if (!cancelled) setLoadingRecord(false);
      });
    return () => {
      cancelled = true;
    };
  }, [advocateId, isEdit]);

  const initialValues = useMemo(
    (): AdvocateFormValues => (record ? recordToForm(record) : emptyAdvocateForm()),
    [record]
  );

  if (isEdit && loadingRecord) {
    return (
      <div className="cg-entry-page legal-entry-page">
        <div className="legal-entry-state">
          <LoadingSpinner label="Loading advocate…" size="sm" />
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
            const payload = {
              advocateCode: values.advocateCode.trim() || null,
              advocateName: values.advocateName.trim(),
              advocateShort: values.advocateShort.trim(),
              branchId: Number(values.branchId),
              appointmentDate: values.appointmentDate,
              cityId: values.cityId ? Number(values.cityId) : null,
              cityName: values.cityName.trim() || null,
              address1: values.address1.trim() || null,
              address2: values.address2.trim() || null,
              address3: values.address3.trim() || null,
              phoneOff1: values.phoneOff1.trim() || null,
              phoneOff2: values.phoneOff2.trim() || null,
              phoneRes1: values.phoneRes1.trim() || null,
              phoneRes2: values.phoneRes2.trim() || null,
              mobile: values.mobile.trim() || null,
              email: values.email.trim() || null,
              status: values.status || 'Active',
            };
            if (isEdit && advocateId) {
              await advocateApi.update(advocateId, payload);
            } else {
              await advocateApi.create(payload);
            }
            navigate(LIST_PATH, {
              state: { flash: `Advocate ${isEdit ? 'updated' : 'created'} successfully.` },
            });
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save advocate.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ isSubmitting, status }) => (
          <Form className="cg-entry-form" noValidate>
            <div className="entry-titlebar">
              <h2 className="cg-entry-title">
                <span className="cg-entry-title-line" aria-hidden="true" />
                <Scale size={18} aria-hidden="true" />
                <span>{title}</span>
                <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
              </h2>
              <EntryUniqueCode
                entity="advocate"
                label="Advocate Code"
                value={record?.advocateCode}
                recordId={advocateId}
              />
            </div>

            {status ? <div className="cg-entry-alert">{status}</div> : null}

            <section>
              <h3 className="cg-entry-section-head">
                <UserRound size={15} aria-hidden="true" />
                Advocate Details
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
                  <TextField name="advocateName" label="Advocate Name" required readOnly={readOnly} />
                </div>
                <div className="cg-entry-col">
                  <TextField name="advocateShort" label="Short Name" required readOnly={readOnly} />
                  <EntryRow label="Appointment Date" required>
                    <DateField name="appointmentDate" disabled={readOnly} />
                    <EntryError name="appointmentDate" />
                  </EntryRow>
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <MapPin size={15} aria-hidden="true" />
                Address
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <TextField name="address1" label="Address Line 1" readOnly={readOnly} />
                  <TextField name="address2" label="Address Line 2" readOnly={readOnly} />
                </div>
                <div className="cg-entry-col">
                  <TextField name="address3" label="Address Line 3" readOnly={readOnly} />
                  <TextField name="cityName" label="City" readOnly={readOnly} />
                </div>
              </div>
            </section>

            <section>
              <h3 className="cg-entry-section-head">
                <Phone size={15} aria-hidden="true" />
                Contact
              </h3>
              <div className="cg-entry-grid">
                <div className="cg-entry-col">
                  <TextField name="mobile" label="Mobile" readOnly={readOnly} />
                  <TextField name="phoneOff1" label="Office Phone 1" readOnly={readOnly} />
                  <TextField name="phoneRes1" label="Residence Phone 1" readOnly={readOnly} />
                </div>
                <div className="cg-entry-col">
                  <TextField name="email" label="Email" type="email" readOnly={readOnly} />
                  <TextField name="phoneOff2" label="Office Phone 2" readOnly={readOnly} />
                  <TextField name="phoneRes2" label="Residence Phone 2" readOnly={readOnly} />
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
