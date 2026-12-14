/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit group form page for the chit groups.
 */
import { Formik, Form, Field, ErrorMessage } from 'formik';
import {
  BadgeIndianRupee,
  BookOpen,
  Building2,
  Calendar,
  ClipboardList,
  FileText,
  Gavel,
  Hash,
  Landmark,
  List,
  Save,
  Users,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { IconField, notifyError, notifySuccess } from '../../components/ui';
import { agentApi, type AgentListRecord } from '../../services/agentService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  branchSettingsApi,
  type AccountOption,
} from '../../services/branchSettingsService';
import {
  buildChitGroupPayload,
  chitGroupApi,
  detailToChitGroupForm,
  emptyChitGroupForm,
  type ChitGroupDetail,
  type ChitGroupFormValues,
  type ChitGroupStatus,
} from '../../services/chitGroupService';
import { employeeApi, type EmployeeListItem } from '../../services/employeeService';
import '../../styles/employee-form.css';

const LIST_PATH = '/masters/chit-group-management';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the ChitGroupFormPageProps type.
*/
type ChitGroupFormPageProps = {
  mode: FormMode;
  groupId?: number;
};

const DAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

/*
 * This function is used to define the toNumber type.
*/
const toNumber = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
};

/*
 * This function is used to define the addMonths type.
*/
const addMonths = (dateText: string, months: number) => {
  if (!dateText || !months) return '';
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  const day = date.getDate();
  date.setMonth(date.getMonth() + months);
  if (date.getDate() < day) date.setDate(0);
  return date.toISOString().slice(0, 10);
};

/*
 * This function is used to define the addDays type.
*/
const addDays = (dateText: string, days: number) => {
  if (!dateText || !days) return '';
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

/*
 * This function is used to define the calcEndDate type.
*/
const calcEndDate = (startDate: string, installments: number, chitType: string) => {
  if (!startDate || !installments || installments <= 0) return '';
  if (chitType === 'Weekly') return addDays(startDate, installments * 7);
  if (chitType === 'Daily') return addDays(startDate, installments);
  return addMonths(startDate, installments);
};

/*
 * This function is used to define the calcInstallment type.
*/
const calcInstallment = (totalChitValue: string, numberOfMembers: string) => {
  const total = toNumber(totalChitValue);
  const members = toNumber(numberOfMembers);
  if (!Number.isFinite(total) || !Number.isFinite(members) || members <= 0 || total <= 0) {
    return '';
  }
  return (total / members).toFixed(2);
};

/*
 * This function is used to define the softDraftValid type.
*/
const softDraftValid = (values: ChitGroupFormValues) => {
  const errors: string[] = [];
  if (!values.groupName.trim()) errors.push('Group name is required');
  if (!values.branchId) errors.push('Branch is required');
  if (!(toNumber(values.numberOfMembers) > 0)) errors.push('Number of members is required');
  if (!values.groupStartDate) errors.push('Start date is required');
  return errors;
};

/*
 * This function is used to define the apiErrorMessage type.
*/
const apiErrorMessage = (err: unknown, fallback: string) => {
  const responseData = (
    err as { response?: { data?: { message?: string; error?: string } } }
  )?.response?.data;
  const fromApi = responseData?.message || responseData?.error;
  if (fromApi) return fromApi;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
};

/*
 * This function is used to define the FieldError type.
*/
function FieldError({ name }: { name: string }) {
  return (
    <div className="text-danger small">
      <ErrorMessage name={name} />
    </div>
  );
}

/*
 * This function is used to define the ToggleRow type.
*/
function ToggleRow({
  label,
  checked,
  disabled,
  onChange,
}: {
  label: string;
  checked: boolean;
  disabled: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="col-12 col-sm-6 col-lg-4 col-xl-2-4 cg-toggle-col">
      <div className="cg-toggle-field">
        <span className="cg-toggle-label">{label}</span>
        <label className="cg-toggle-switch form-check form-switch mb-0">
          <input
            type="checkbox"
            className="form-check-input m-0"
            checked={checked}
            disabled={disabled}
            onChange={(event) => onChange(event.target.checked)}
            aria-label={label}
          />
        </label>
      </div>
    </div>
  );
}

/*
 * This function is used to define the ChitGroupFormPage type.
*/
export default function ChitGroupFormPage({ mode, groupId }: ChitGroupFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [detail, setDetail] = useState<ChitGroupDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountOption[]>([]);
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [agents, setAgents] = useState<AgentListRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedGroupId, setSavedGroupId] = useState<number | null>(
    groupId && Number.isFinite(groupId) ? groupId : null
  );

  const financialLocked = Boolean(detail?.hasTransactions);
  const title =
    mode === 'view'
      ? 'View Chit Group'
      : mode === 'edit'
        ? 'Edit Chit Group'
        : 'Chit Group Entry';

  const loadLookups = useCallback(async () => {
    try {
      const [branchResult, lookupResult, employeeResult, agentResult] = await Promise.all([
        branchApi.list({ page: 1, pageSize: 200 }),
        branchSettingsApi.lookups(),
        employeeApi.list({ page: 1, pageSize: 500 }),
        agentApi.list({ page: 1, pageSize: 500 }),
      ]);
      setBranches(branchResult.data);
      setAccounts((lookupResult.accounts ?? []).filter((a) => a.status === 'Active'));
      setEmployees(employeeResult.data ?? []);
      setAgents(agentResult.data ?? []);
    } catch {
      setBranches([]);
      setAccounts([]);
      setEmployees([]);
      setAgents([]);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !groupId || Number.isNaN(groupId)) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await chitGroupApi.get(groupId);
        if (cancelled) return;
        setDetail(data);
        setSavedGroupId(data.groupId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(apiErrorMessage(err, 'Unable to load chit group.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [groupId, isEdit]);

  const initialValues = useMemo(
    () => (detail ? detailToChitGroupForm(detail) : emptyChitGroupForm()),
    [detail]
  );

  const persist = async (
    values: ChitGroupFormValues,
    status: ChitGroupStatus,
    setFieldValue: (field: string, value: unknown) => unknown
  ) => {
    const payload = buildChitGroupPayload({ ...values, groupStatus: status });
    if (savedGroupId) {
      await chitGroupApi.update(savedGroupId, payload);
      await setFieldValue('groupStatus', status);
      return savedGroupId;
    }
    const created = await chitGroupApi.create(payload);
    setSavedGroupId(created.groupId);
    await setFieldValue('groupCode', created.groupCode);
    await setFieldValue('groupStatus', status);
    return created.groupId;
  };

  if (loadingRecord) {
    return (
      <div className="emp-page">
        <p className="text-muted mb-0">Loading chit group...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="emp-page">
        <div className="emp-page-header mb-3">
          <Link to={LIST_PATH} className="text-decoration-none small text-muted">
            ← Back to chit groups
          </Link>
          <h2 className="h4 mb-0 mt-1">{title}</h2>
        </div>
        <div className="alert alert-danger">{loadError}</div>
        <Link to={LIST_PATH} className="btn btn-outline-secondary">
          Back to list
        </Link>
      </div>
    );
  }

  return (
    <div className="emp-page emp-page--flat">
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({
          values,
          setFieldValue,
          setValues,
          setErrors,
          setStatus,
          isSubmitting,
          status,
          setSubmitting,
        }) => {
          const syncInstallment = async (total: string, members: string) => {
            const amount = calcInstallment(total, members);
            if (amount) await setFieldValue('monthlySubscriptionAmount', amount);
          };

          const syncEndDate = async (
            startDate: string,
            installments: string,
            chitType: string
          ) => {
            const count = toNumber(installments);
            if (!startDate || !Number.isFinite(count) || count <= 0) return;
            await setFieldValue('groupEndDate', calcEndDate(startDate, count, chitType));
          };

          const saveDraft = async (): Promise<number | null> => {
            if (readOnly) return null;
            const softErrors = softDraftValid(values);
            if (softErrors.length) {
              setSuccessMessage(null);
              const message = softErrors.join('. ');
              setStatus(message);
              notifyError(message);
              return null;
            }

            const synced = { ...values };
            const installment = calcInstallment(
              synced.totalChitValue,
              synced.numberOfMembers
            );
            if (installment) {
              synced.monthlySubscriptionAmount = installment;
              await setFieldValue('monthlySubscriptionAmount', installment);
            }
            if (
              !(toNumber(synced.maximumMembers) > 0) &&
              toNumber(synced.numberOfMembers) > 0
            ) {
              synced.maximumMembers = synced.numberOfMembers;
              await setFieldValue('maximumMembers', synced.numberOfMembers);
            }

            setStatus(null);
            setSuccessMessage(null);
            setSubmitting(true);
            try {
              const id = await persist(
                synced,
                synced.groupStatus || 'running',
                setFieldValue
              );
              notifySuccess('Chit group saved successfully.');
              setSuccessMessage('Chit group saved successfully.');
              return id;
            } catch (err: unknown) {
              setSuccessMessage(null);
              const message = apiErrorMessage(err, 'Unable to save draft.');
              setStatus(message);
              notifyError(message);
              return null;
            } finally {
              setSubmitting(false);
            }
          };

          const saveForm = async () => {
            const id = await saveDraft();
            if (id == null) return;
            navigate(LIST_PATH, { replace: true });
          };

          const onFileChange = (event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];
            if (!file) return;
            void (async () => {
              try {
                setStatus(null);
                const uploaded = await chitGroupApi.uploadSupportingDocument(file);
                await setFieldValue('supportingDocuments', uploaded.filePath);
                notifySuccess('Supporting document uploaded.');
              } catch (err: unknown) {
                await setFieldValue('supportingDocuments', '');
                const message = apiErrorMessage(err, 'Unable to upload supporting document.');
                setStatus(message);
                notifyError(message);
              } finally {
                event.target.value = '';
              }
            })();
          };

          const handleCancel = () => {
            if (!readOnly && mode === 'edit' && detail) {
              setValues(detailToChitGroupForm(detail));
              setErrors({});
              setStatus(null);
              setSuccessMessage(null);
            }
            navigate(LIST_PATH);
          };

          const statusOptions: ChitGroupStatus[] = [
            'running',
            'Draft',
            'Pending Approval',
            'Active',
            'Completed',
            'Closed',
          ];

          const locked = readOnly || financialLocked;

          return (
            <Form>
              <div className="emp-form-shell emp-form-shell--single">
                <section className="emp-form-main">
                  <div className="emp-form-header emp-form-header--inline">
                    <ClipboardList size={16} className="text-primary" />
                    <div className="emp-form-header-copy">
                      <h2>{title}</h2>
                      <p>Complete all group details in one form.</p>
                    </div>
                    <div className="emp-form-header-aside">
                      <label className="emp-form-header-code-label" htmlFor="cg-group-code">
                        Group Code
                      </label>
                      <Field
                        id="cg-group-code"
                        name="groupCode"
                        className="form-control emp-form-header-code-input"
                        placeholder="Auto on create"
                        disabled
                      />
                    </div>
                  </div>

                  {successMessage && (
                    <div className="alert alert-success py-2">{successMessage}</div>
                  )}
                  {status && <div className="alert alert-danger py-2">{status}</div>}
                  {financialLocked && (
                    <div className="alert alert-warning py-2">
                      Financial settings are locked because transactions already exist for this
                      group.
                    </div>
                  )}

                  <div className="emp-form-body emp-form-body--stacked">
                    <section className="emp-form-section" aria-labelledby="cg-section-general">
                      <div className="emp-form-section-head">
                        <Building2 size={16} />
                        <div>
                          <h3 id="cg-section-general">General Information</h3>
                          <p>Group identity &amp; schedule</p>
                        </div>
                      </div>
                      <div className="row g-2 cg-form-grid">
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={ClipboardList} label="Group Name" required>
                            <Field name="groupName" className="form-control" disabled={readOnly} />
                          </IconField>
                          <FieldError name="groupName" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Building2} label="Branch" required>
                            <Field
                              as="select"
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
                          </IconField>
                          <FieldError name="branchId" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={BadgeIndianRupee} label="Chit Amount" required>
                            <Field
                              name="totalChitValue"
                              type="number"
                              className="form-control"
                              disabled={locked}
                              onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                                const next = event.target.value;
                                await setFieldValue('totalChitValue', next);
                                await syncInstallment(next, values.numberOfMembers);
                              }}
                            />
                          </IconField>
                          <FieldError name="totalChitValue" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Hash} label="No. Of Instalments" required>
                            <Field
                              name="chitDurationMonths"
                              type="number"
                              className="form-control"
                              disabled={locked}
                              onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                                const next = event.target.value;
                                await setFieldValue('chitDurationMonths', next);
                                await syncEndDate(
                                  values.groupStartDate,
                                  next,
                                  values.chitType
                                );
                              }}
                            />
                          </IconField>
                          <FieldError name="chitDurationMonths" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Users} label="Number of Members" required>
                            <Field
                              name="numberOfMembers"
                              type="number"
                              className="form-control"
                              disabled={readOnly}
                              onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                                const next = event.target.value;
                                await setFieldValue('numberOfMembers', next);
                                if (!values.maximumMembers) {
                                  await setFieldValue('maximumMembers', next);
                                }
                                await syncInstallment(values.totalChitValue, next);
                              }}
                            />
                          </IconField>
                          <FieldError name="numberOfMembers" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Gavel} label="Auction Type">
                            <Field
                              as="select"
                              name="chitType"
                              className="form-select"
                              disabled={readOnly}
                              onChange={async (event: ChangeEvent<HTMLSelectElement>) => {
                                const nextType = event.target.value;
                                await setFieldValue('chitType', nextType);
                                await syncEndDate(
                                  values.groupStartDate,
                                  values.chitDurationMonths,
                                  nextType
                                );
                              }}
                            >
                              <option value="Monthly">Monthly</option>
                              <option value="Weekly">Weekly</option>
                              <option value="Daily">Daily</option>
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={FileText} label="Reg. Number">
                            <Field name="regNumber" className="form-control" disabled={readOnly} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Calendar} label="Reg. Date">
                            <Field
                              type="date"
                              name="regDate"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Calendar} label="Commencing Date" required>
                            <Field
                              type="date"
                              name="groupStartDate"
                              className="form-control"
                              disabled={readOnly}
                              onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                                const next = event.target.value;
                                await setFieldValue('groupStartDate', next);
                                await syncEndDate(next, values.chitDurationMonths, values.chitType);
                              }}
                            />
                          </IconField>
                          <FieldError name="groupStartDate" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Calendar} label="Termination Date">
                            <Field
                              type="date"
                              name="groupEndDate"
                              className="form-control"
                              disabled
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Hash} label="Chit Series">
                            <Field name="chitSeries" className="form-control" disabled={readOnly} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Hash} label="Chit No.">
                            <Field name="chitNo" className="form-control" disabled={readOnly} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={FileText} label="PSO Number">
                            <Field name="psoNumber" className="form-control" disabled={readOnly} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Calendar} label="PSO Date">
                            <Field
                              type="date"
                              name="psoDate"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={BookOpen} label="Group Category">
                            <Field
                              as="select"
                              name="groupCategory"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="Regular Chit">Regular Chit</option>
                              <option value="Special Chit">Special Chit</option>
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-5 col-lg-3">
                          <IconField icon={ClipboardList} label="Group Status">
                            <Field
                              as="select"
                              name="groupStatus"
                              className="form-select"
                              disabled={readOnly}
                            >
                              {statusOptions.map((item) => (
                                <option key={item} value={item}>
                                  {item === 'running' ? 'Running' : item}
                                </option>
                              ))}
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-7 col-lg-9">
                          <IconField label="Description">
                            <Field
                            as="textarea"
                            name="description"
                            placeholder=" " className="form-control form-control--inline"
                            rows={1}
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                      </div>
                    </section>

                    <section className="emp-form-section" aria-labelledby="cg-section-company">
                      <div className="emp-form-section-head">
                        <Landmark size={16} />
                        <div>
                          <h3 id="cg-section-company">Company Information</h3>
                          <p>Commission &amp; posting</p>
                        </div>
                      </div>
                      <div className="row g-2 cg-form-grid">
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Company Chit No.">
                            <Field name="companyChitNo" placeholder=" " className="form-control" disabled={readOnly} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="No Auction Instalment">
                            <Field
                            name="noAuctionInstalment"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Company Commission %" required>
                            <Field
                            name="commissionPercentage"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={locked}
                          />
                          </IconField>
                          <FieldError name="commissionPercentage" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Max Ceiling %">
                            <Field
                            name="maxCeilingPercent"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={locked}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Penalty NPS %">
                            <Field
                            name="penaltyNpsPercent"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={locked}
                            onChange={async (event: ChangeEvent<HTMLInputElement>) => {
                              const next = event.target.value;
                              await setFieldValue('penaltyNpsPercent', next);
                              await setFieldValue('latePaymentPenalty', next);
                            }}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Penalty PS %">
                            <Field
                            name="penaltyPsPercent"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={locked}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Inst. Amount">
                            <Field
                              name="monthlySubscriptionAmount"
                              type="number"
                              placeholder=" "
                              className="form-control"
                              disabled={locked}
                              title="Auto-calculated; editable"
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="GST (%)">
                            <Field
                              name="gstPercentage"
                              type="number"
                              placeholder=" "
                              className="form-control"
                              disabled={locked}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Minimum Bid (%)">
                            <Field
                              name="minimumBidPercentage"
                              type="number"
                              placeholder=" "
                              className="form-control"
                              disabled={locked}
                            />
                          </IconField>
                          <FieldError name="minimumBidPercentage" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Maximum Bid (%)">
                            <Field
                              name="maximumBidPercentage"
                              type="number"
                              placeholder=" "
                              className="form-control"
                              disabled={locked}
                            />
                          </IconField>
                          <FieldError name="maximumBidPercentage" />
                        </div>
                      </div>

                      <div className="cg-toggle-panel">
                        <div className="cg-toggle-panel-title">Posting Options</div>
                        <div className="row g-2 cg-toggle-grid">
                          <ToggleRow
                            label="Round Dividend"
                            checked={Boolean(values.roundDividend)}
                            disabled={readOnly}
                            onChange={(next) => {
                              void setFieldValue('roundDividend', next);
                            }}
                          />
                          <ToggleRow
                            label="Account Posting — All"
                            checked={Boolean(values.accountPostingAll)}
                            disabled={readOnly}
                            onChange={(next) => {
                              void setFieldValue('accountPostingAll', next);
                            }}
                          />
                          <ToggleRow
                            label="Account Posting — Auction"
                            checked={Boolean(values.accountPostingAuction)}
                            disabled={readOnly}
                            onChange={(next) => {
                              void setFieldValue('accountPostingAuction', next);
                            }}
                          />
                          <ToggleRow
                            label="Account Posting — Payments"
                            checked={Boolean(values.accountPostingPayments)}
                            disabled={readOnly}
                            onChange={(next) => {
                              void setFieldValue('accountPostingPayments', next);
                            }}
                          />
                          <ToggleRow
                            label="Account Posting — Receipts"
                            checked={Boolean(values.accountPostingReceipts)}
                            disabled={readOnly}
                            onChange={(next) => {
                              void setFieldValue('accountPostingReceipts', next);
                            }}
                          />
                        </div>
                      </div>
                    </section>

                    <section className="emp-form-section" aria-labelledby="cg-section-auction">
                      <div className="emp-form-section-head">
                        <Gavel size={16} />
                        <div>
                          <h3 id="cg-section-auction">Auction Information</h3>
                          <p>Auction rules &amp; bids</p>
                        </div>
                      </div>
                      <div className="row g-2 cg-form-grid">
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auctions Per Month">
                            <Field
                            name="auctionsPerMonth"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Inst. Amount">
                            <Field
                            name="monthlySubscriptionAmount"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={locked}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auction Day" required>
                            <Field
                            as="select"
                            name="auctionDay"
                            className="form-select"
                            disabled={readOnly}
                          >
                            {DAYS.map((day) => (
                              <option key={day} value={day}>
                                {day}
                              </option>
                            ))}
                          </Field>
                          </IconField>
                          <FieldError name="auctionDay" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auction Week No.">
                            <Field
                              as="select"
                              name="auctionWeekNo"
                              className="form-select"
                              disabled={readOnly}
                            >
                              {[1, 2, 3, 4, 5].map((week) => (
                                <option key={week} value={String(week)}>
                                  Week {week}
                                </option>
                              ))}
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auction Time From">
                            <Field
                              type="time"
                              name="auctionTime"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auction Time To">
                            <Field
                            type="time"
                            name="auctionTimeTo"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auction Type" required>
                            <Field
                            as="select"
                            name="auctionType"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="Open">Open</option>
                            <option value="Closed">Closed</option>
                            <option value="Online">Online</option>
                          </Field>
                          </IconField>
                          <FieldError name="auctionType" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auction Frequency" required>
                            <Field
                            as="select"
                            name="auctionFrequency"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="Monthly">Monthly</option>
                            <option value="Weekly">Weekly</option>
                          </Field>
                          </IconField>
                          <FieldError name="auctionFrequency" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Auction Location">
                            <Field
                            name="auctionLocation"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Dividend Distribution" required>
                            <Field
                            as="select"
                            name="dividendDistribution"
                            className="form-select"
                            disabled={readOnly}
                          >
                            <option value="equal">Equal</option>
                            <option value="proportional">Proportional</option>
                          </Field>
                          </IconField>
                          <FieldError name="dividendDistribution" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Minimum Bid">
                            <Field
                            type="number"
                            name="minimumBid"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Maximum Bid">
                            <Field
                            type="number"
                            name="maximumBid"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Bid Increment">
                            <Field
                            type="number"
                            name="bidIncrementAmount"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                      </div>
                    </section>

                    <section className="emp-form-section" aria-labelledby="cg-section-fdr">
                      <div className="emp-form-section-head">
                        <BadgeIndianRupee size={16} />
                        <div>
                          <h3 id="cg-section-fdr">F.D.R Information</h3>
                          <p>Fixed deposit details</p>
                        </div>
                      </div>
                      <div className="row g-2 cg-form-grid">
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="F.D.R Number">
                            <Field name="fdrNumber" placeholder=" " className="form-control" disabled={readOnly} />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="F.D.R Date">
                            <Field
                            type="date"
                            name="fdrDate"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="F.D.R Amount">
                            <Field
                            name="fdrAmount"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Maturity Amount">
                            <Field
                            name="fdrMaturityAmount"
                            type="number"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Maturity Date">
                            <Field
                            type="date"
                            name="fdrMaturityDate"
                            placeholder=" " className="form-control"
                            disabled={readOnly}
                          />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Interest Period">
                            <Field
                              as="select"
                              name="fdrInterestPeriod"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="Monthly">Monthly</option>
                              <option value="Quarterly">Quarterly</option>
                              <option value="Half-Yearly">Half-Yearly</option>
                              <option value="Yearly">Yearly</option>
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Rate of Interest %">
                            <Field
                              name="fdrRateOfInterest"
                              type="number"
                              placeholder=" "
                              className="form-control"
                              disabled={readOnly}
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField label="Bank Name">
                            <Field name="fdrBankName" placeholder=" " className="form-control" disabled={readOnly} />
                          </IconField>
                        </div>
                        <ToggleRow
                          label="Send SMS"
                          checked={Boolean(values.sendSms)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('sendSms', next);
                          }}
                        />
                      </div>
                    </section>

                    <section className="emp-form-section" aria-labelledby="cg-section-enrollment">
                      <div className="emp-form-section-head">
                        <Users size={16} />
                        <div>
                          <h3 id="cg-section-enrollment">Enrollment</h3>
                          <p>Member enrollment window</p>
                        </div>
                      </div>
                      <div className="row g-2 cg-form-grid">
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Calendar} label="Enrollment Start Date" required>
                            <Field
                              type="date"
                              name="enrollmentStartDate"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </IconField>
                          <FieldError name="enrollmentStartDate" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Calendar} label="Enrollment End Date" required>
                            <Field
                              type="date"
                              name="enrollmentEndDate"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </IconField>
                          <FieldError name="enrollmentEndDate" />
                        </div>
                        <div className="col-12 col-sm-6 col-lg-4">
                          <IconField icon={Users} label="Maximum Members" required>
                            <Field
                              type="number"
                              name="maximumMembers"
                              className="form-control"
                              disabled={readOnly}
                            />
                          </IconField>
                          <FieldError name="maximumMembers" />
                        </div>
                        <ToggleRow
                          label="Allow New Enrollment"
                          checked={Boolean(values.allowNewEnrollment)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('allowNewEnrollment', next);
                          }}
                        />
                        <ToggleRow
                          label="Guarantor Required"
                          checked={Boolean(values.requireGuarantor)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('requireGuarantor', next);
                          }}
                        />
                        <ToggleRow
                          label="KYC Required"
                          checked={Boolean(values.requireKyc)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('requireKyc', next);
                          }}
                        />
                        <ToggleRow
                          label="Allow Member Transfer"
                          checked={Boolean(values.allowMemberTransfer)}
                          disabled={readOnly}
                          onChange={(next) => {
                            void setFieldValue('allowMemberTransfer', next);
                          }}
                        />
                      </div>
                    </section>

                    <section className="emp-form-section" aria-labelledby="cg-section-accounts">
                      <div className="emp-form-section-head">
                        <BookOpen size={16} />
                        <div>
                          <h3 id="cg-section-accounts">Accounting</h3>
                          <p>Ledger account mapping</p>
                        </div>
                      </div>
                      <div className="row g-2 cg-form-grid">
                        {(
                          [
                            ['collectionAccountId', 'Chit Collection Account'],
                            ['liabilityAccountId', 'Chit Liability Account'],
                            ['commissionIncomeAccountId', 'Commission Income Account'],
                            ['penaltyIncomeAccountId', 'Penalty Income Account'],
                            ['dividendPayableAccountId', 'Dividend Payable Account'],
                            ['auctionPrizePayableAccountId', 'Auction Prize Payable Account'],
                          ] as const
                        ).map(([name, label]) => (
                          <div className="col-12 col-sm-6 col-lg-4" key={name}>
                            <IconField label={label} required>
                              <Field
                                as="select"
                                name={name}
                                className="form-select"
                                disabled={readOnly}
                              >
                                <option value="">Select account</option>
                                {accounts.map((account) => (
                                  <option key={account.accountId} value={String(account.accountId)}>
                                    {account.accountName} ({account.accountCode})
                                  </option>
                                ))}
                              </Field>
                            </IconField>
                            <FieldError name={name} />
                          </div>
                        ))}
                      </div>
                    </section>

                    <section className="emp-form-section" aria-labelledby="cg-section-additional">
                      <div className="emp-form-section-head">
                        <ClipboardList size={16} />
                        <div>
                          <h3 id="cg-section-additional">Additional</h3>
                          <p>Manager, agent &amp; files</p>
                        </div>
                      </div>
                      <div className="row g-2 cg-form-grid cg-form-grid--additional">
                        <div className="col-12 col-sm-6 col-lg-3">
                          <IconField label="Group Manager">
                            <Field
                              as="select"
                              name="groupManagerId"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="">Select employee</option>
                              {employees.map((employee) => (
                                <option key={employee.userID} value={String(employee.userID)}>
                                  {employee.fullName ||
                                    [employee.firstName, employee.lastName]
                                      .filter(Boolean)
                                      .join(' ') ||
                                    employee.employeeCode ||
                                    `Employee #${employee.userID}`}
                                </option>
                              ))}
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <IconField label="Assigned Agent">
                            <Field
                              as="select"
                              name="assignedAgentId"
                              className="form-select"
                              disabled={readOnly}
                            >
                              <option value="">Select agent</option>
                              {agents.map((agent) => (
                                <option key={agent.agentId} value={String(agent.agentId)}>
                                  {agent.agentName} ({agent.agentCode})
                                </option>
                              ))}
                            </Field>
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <IconField label="Remarks">
                            <Field
                              as="textarea"
                              name="remarks"
                              placeholder=" "
                              className="form-control form-control--inline"
                              rows={1}
                              disabled={readOnly}
                              title="User notes only (meta stored separately)"
                            />
                          </IconField>
                        </div>
                        <div className="col-12 col-sm-6 col-lg-3">
                          <IconField label="Supporting Documents">
                            <input
                              type="file"
                              className="form-control"
                              disabled={readOnly}
                              onChange={onFileChange}
                            />
                          </IconField>
                          {values.supportingDocuments ? (
                            <small className="text-muted d-block mt-1 text-truncate">
                              {values.supportingDocuments.startsWith('/uploads/')
                                ? values.supportingDocuments.split('/').pop()
                                : 'Document attached'}
                              {!readOnly && (
                                <button
                                  type="button"
                                  className="btn btn-link btn-sm p-0 ms-2"
                                  onClick={() => {
                                    void setFieldValue('supportingDocuments', '');
                                  }}
                                >
                                  Clear
                                </button>
                              )}
                            </small>
                          ) : null}
                        </div>
                      </div>
                    </section>
                  </div>

                  <div className="emp-form-footer">
                    <div className="emp-form-footer-col emp-form-footer-col--start">
                      <Link
                        to={LIST_PATH}
                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                      >
                        <List size={13} />
                        Go List
                      </Link>
                    </div>

                    <div className="emp-form-footer-col emp-form-footer-col--center">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center gap-1"
                        onClick={() => handleCancel()}
                      >
                        <X size={13} />
                        {readOnly ? 'Close' : 'Cancel'}
                      </button>
                    </div>

                    <div className="emp-form-footer-col emp-form-footer-col--end">
                      {readOnly ? null : (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary d-inline-flex align-items-center gap-1"
                          disabled={isSubmitting}
                          onClick={() => {
                            void saveForm();
                          }}
                        >
                          <Save size={13} />
                          {isSubmitting ? 'Saving...' : 'Save'}
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}