/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the advocate form page for the suite file masters advocates.
 */
import { Formik, Form, Field } from 'formik';
import { MapPin, Phone, Scale, UserRound } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  advocateApi,
  emptyAdvocateForm,
  type AdvocateFormValues,
  type AdvocateRecord,
} from '../../../services/advocateService';
import { branchApi, type BranchRecord } from '../../../services/branchService';

const LIST_PATH = '/suite-file-masters/advocates';
const COL = 'col-12 col-md-6 col-lg-4';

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

/*
 * This function is used to define the recordToForm type.
*/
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

/*
 * This function is used to define the TextField type.
*/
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
    <div className={COL}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field
        id={name}
        name={name}
        type={type}
        className="form-control"
        placeholder={placeholder}
        disabled={readOnly}
      />
      <MasterFieldError name={name} />
    </div>
  );
}

/*
 * This function is used to define the AdvocateFormPage type.
*/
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

  return (
    <MasterFormShell
      icon={<Scale size={18} />}
      title={title}
      subtitle="Advocates appointed branch-wise to handle suit cases."
      listPath={LIST_PATH}
      listLabel="Advocates"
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
            <Form noValidate>
              <MasterSection icon={<UserRound size={15} />} title="Advocate Details">
                <div className="row g-2 g-md-3">
                  {isEdit ? (
                    <div className={COL}>
                      <ReqLabel htmlFor="advocateCode">Advocate Code</ReqLabel>
                      <Field
                        id="advocateCode"
                        name="advocateCode"
                        className="form-control"
                        disabled
                      />
                    </div>
                  ) : null}
                  <div className={COL}>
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
                  <TextField
                    name="advocateName"
                    label="Advocate Name"
                    required
                    readOnly={readOnly}
                  />
                  <TextField
                    name="advocateShort"
                    label="Short Name"
                    required
                    readOnly={readOnly}
                  />
                  <TextField
                    name="appointmentDate"
                    label="Appointment Date"
                    type="date"
                    required
                    readOnly={readOnly}
                  />
                </div>
              </MasterSection>

              <MasterSection icon={<MapPin size={15} />} title="Address">
                <div className="row g-2 g-md-3">
                  <TextField name="address1" label="Address Line 1" readOnly={readOnly} />
                  <TextField name="address2" label="Address Line 2" readOnly={readOnly} />
                  <TextField name="address3" label="Address Line 3" readOnly={readOnly} />
                  <TextField name="cityName" label="City" readOnly={readOnly} />
                </div>
              </MasterSection>

              <MasterSection icon={<Phone size={15} />} title="Contact">
                <div className="row g-2 g-md-3">
                  <TextField name="mobile" label="Mobile" readOnly={readOnly} />
                  <TextField name="email" label="Email" type="email" readOnly={readOnly} />
                  <TextField name="phoneOff1" label="Office Phone 1" readOnly={readOnly} />
                  <TextField name="phoneOff2" label="Office Phone 2" readOnly={readOnly} />
                  <TextField name="phoneRes1" label="Residence Phone 1" readOnly={readOnly} />
                  <TextField name="phoneRes2" label="Residence Phone 2" readOnly={readOnly} />
                </div>
              </MasterSection>

              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Advocate' : 'Save Advocate'}
                onCancel={() => navigate(LIST_PATH)}
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
