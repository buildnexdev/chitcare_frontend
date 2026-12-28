/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the chit group form page for the chit groups.
 */
import { Formik, Form } from 'formik';
import {
  Building2,
  Calendar,
  Gavel,
  Info,
  Landmark,
  List,
  Users,
  Loader2,
  MessageCircle,
  Plus,
  Save,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { notifyError, notifySuccess } from '../../components/ui';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  buildChitGroupPayload,
  chitGroupApi,
  detailToChitGroupForm,
  emptyChitGroupForm,
  type ChitGroupDetail,
  type ChitGroupFormValues,
  type ChitGroupStatus,
} from '../../services/chitGroupService';
import '../../styles/chit-group-entry.css';
import EntryUniqueCode, { useEntryUniqueCode } from '../../components/layout/EntryUniqueCode';
import { useEntryPermission } from '../../permissions/useEntryPermission';

const LIST_PATH = '/masters/chit-group-management';
const BRANCH_KEY = 'chitsolution-active-branch-id';

type FormMode = 'create' | 'edit' | 'view';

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

const toNumber = (value: string) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : NaN;
};

/**
 * @description Adds months to a date
 * @param dateText - The date to add months to
 * @param months - The number of months to add
 * @returns The new date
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

/**
 * @description Adds days to a date
 * @param dateText - The date to add days to
 * @param days - The number of days to add
 * @returns The new date
 */
const addDays = (dateText: string, days: number) => {
  if (!dateText || !days) return '';
  const date = new Date(`${dateText}T00:00:00`);
  if (Number.isNaN(date.getTime())) return '';
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
};

/**
 * @description Calculates the end date of a chit group
 * @param startDate - The start date of the chit group
 * @param installments - The number of installments
 * @param chitType - The type of chit group
 * @returns The end date
 */
const calcEndDate = (startDate: string, installments: number, chitType: string) => {
  if (!startDate || !installments || installments <= 0) return '';
  if (chitType === 'Weekly') return addDays(startDate, installments * 7);
  if (chitType === 'Daily') return addDays(startDate, installments);
  return addMonths(startDate, installments);
};

/**
 * @description Calculates the installment amount of a chit group
 * @param totalChitValue - The total chit value
 * @param numberOfMembers - The number of members
 * @returns The installment amount
 */
const calcInstallment = (totalChitValue: string, numberOfMembers: string) => {
  const total = toNumber(totalChitValue);
  const members = toNumber(numberOfMembers);
  if (!Number.isFinite(total) || !Number.isFinite(members) || members <= 0 || total <= 0) {
    return '';
  }
  return (total / members).toFixed(2);
};

/**
 * @description Converts an ISO date to a display date
 * @param iso - The ISO date
 * @returns The display date
 */
const toDisplayDate = (iso: string) => {
  const match = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
};

/**
 * @description Converts a display date to an ISO date
 * @param text - The display date
 * @returns The ISO date
 */
const fromDisplayDate = (text: string) => {
  const match = text.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return '';
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return '';
  }
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

/**
 * @description Parses a clock time
 * @param value - The clock time
 * @returns The parsed clock time
 */
const parseClock = (value: string) => {
  const raw = value.trim();
  const twentyFour = raw.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (twentyFour) {
    let hours = Number(twentyFour[1]);
    const minutes = twentyFour[2];
    const meridian = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    if (hours === 0) hours = 12;
    return { clock: `${String(hours).padStart(2, '0')}:${minutes}`, meridian };
  }
  const twelve = raw.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (twelve) {
    return {
      clock: `${twelve[1].padStart(2, '0')}:${twelve[2]}`,
      meridian: twelve[3].toUpperCase(),
    };
  }
  return { clock: '', meridian: 'AM' };
};

/**
 * @description Normalizes a clock time
 * @param clock - The clock time
 * @returns The normalized clock time
 */
const normalizeClock = (clock: string) => {
  const raw = clock.trim();
  const hourOnly = raw.match(/^(\d{1,2})$/);
  if (hourOnly) {
    const hours = Number(hourOnly[1]);
    if (hours >= 1 && hours <= 12) return `${String(hours).padStart(2, '0')}:00`;
  }
  const match = raw.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return '';
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours < 1 || hours > 12 || minutes > 59) return '';
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
};

/**
 * @description Converts a clock time to a stored time
 * @param clock - The clock time
 * @param meridian - The meridian
 * @returns The stored time
 */
const toStoredTime = (clock: string, meridian: string) => {
  const normalized = normalizeClock(clock);
  if (!normalized) return '';
  return `${normalized} ${meridian}`;
};

/**
 * @description Validates the form values
 * @param values - The form values
 * @returns The validation errors
 */
const entryErrors = (values: ChitGroupFormValues) => {
  const errors: string[] = [];
  if (!values.groupName.trim()) errors.push('Group name is required');
  if (!values.branchId) errors.push('Branch is required');
  if (!(toNumber(values.totalChitValue) > 0)) errors.push('Chit amount is required');
  if (!(toNumber(values.chitDurationMonths) > 0)) errors.push('No. of instalments is required');
  if (!values.regDate) errors.push('Reg. date is required');
  if (!values.groupStartDate) errors.push('Commencing date is required');
  if (!values.companyChitNo.trim()) errors.push('Company chit no. is required');
  if (!values.noAuctionInstalment.trim()) errors.push('No auction instalment is required');
  if (values.commissionPercentage.trim() === '') errors.push('Company commission is required');
  if (values.penaltyNpsPercent.trim() === '') errors.push('Penalty for NPS is required');
  if (values.penaltyPsPercent.trim() === '') errors.push('Penalty for PS is required');
  if (!values.auctionDay) errors.push('Auction day is required');
  if (!(toNumber(values.monthlySubscriptionAmount) > 0)) errors.push('Inst. amount is required');
  if (!values.auctionTime) errors.push('Auction time from is required');
  return errors;
};

/**
 * @description Converts an error to an error message
 * @param err - The error
 * @param fallback - The fallback error message
 * @returns The error message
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

/**
 * @description A row in the form
 * @param label - The label
 * @param required - Whether the field is required
 * @param children - The children
 * @returns The row
 */
function EntryRow({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="cg-entry-row">
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className="cg-entry-control">{children}</span>
    </label>
  );
}

/**
 * @description A date box in the form
 * @param value - The value
 * @param disabled - Whether the date box is disabled
 * @param onChange - The function to call when the date changes
 * @returns The date box
 */
function DateBox({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (iso: string) => void;
}) {
  const pickerRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(toDisplayDate(value));

  useEffect(() => {
    setText(toDisplayDate(value));
  }, [value]);

  const commit = (next: string) => {
    setText(next);
    const iso = fromDisplayDate(next);
    if (iso || next.trim() === '') onChange(iso);
  };

  return (
    <span className="cg-entry-date">
      <input
        type="text"
        value={text}
        placeholder="DD/MM/YYYY"
        disabled={disabled}
        onChange={(event) => commit(event.target.value)}
      />
      <button
        type="button"
        className="cg-entry-cal"
        disabled={disabled}
        aria-label="Choose date"
        onClick={() => pickerRef.current?.showPicker?.()}
      >
        <Calendar size={14} />
      </button>
      <input
        ref={pickerRef}
        type="date"
        value={value}
        disabled={disabled}
        tabIndex={-1}
        onChange={(event) => onChange(event.target.value)}
      />
    </span>
  );
}

/**
 * @description A time box in the form
 * @param value - The value
 * @param disabled - Whether the time box is disabled
 * @param onChange - The function to call when the time changes
 * @returns The time box
 */
function TimeBox({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (clock: string) => void;
}) {
  const parsed = parseClock(value);
  const [text, setText] = useState(parsed.clock);

  useEffect(() => {
    setText(parseClock(value).clock);
  }, [value]);

  return (
    <input
      type="text"
      value={text}
      disabled={disabled}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        if (next.trim() === '' || normalizeClock(next)) onChange(next.trim());
      }}
      onBlur={() => {
        const normalized = normalizeClock(text);
        if (normalized) {
          setText(normalized);
          onChange(normalized);
        }
      }}
    />
  );
}

/**
 * @description A branch prefill in the form
 * @param enabled - Whether the branch prefill is enabled
 * @param branchId - The branch id
 * @param branches - The branches
 * @param setFieldValue - The function to call when the field value changes
 * @returns The branch prefill
 */
function BranchPrefill({
  enabled,
  branchId,
  branches,
  setFieldValue,
}: {
  enabled: boolean;
  branchId: string;
  branches: BranchRecord[];
  setFieldValue: (field: string, value: unknown) => unknown;
}) {
  useEffect(() => {
    if (!enabled || branchId || !branches.length) return;
    const saved = localStorage.getItem(BRANCH_KEY);
    if (saved && branches.some((branch) => String(branch.branchID) === saved)) {
      void setFieldValue('branchId', saved);
    }
  }, [branchId, branches, enabled, setFieldValue]);
  return null;
}

export default function ChitGroupFormPage({ mode, groupId }: ChitGroupFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');

  const [detail, setDetail] = useState<ChitGroupDetail | null>(null);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [savedGroupId, setSavedGroupId] = useState<number | null>(
    groupId && Number.isFinite(groupId) ? groupId : null
  );

  const uniqueCode = useEntryUniqueCode(mode === 'create' ? 'chitGroup' : undefined, detail?.groupCode);
  const financialLocked = Boolean(detail?.hasTransactions);
  const title =
    mode === 'view' ? 'VIEW CHIT GROUP' : mode === 'edit' ? 'EDIT CHIT GROUP' : 'CHIT GROUP ENTRY';

  const loadLookups = useCallback(async () => {
    try {
      const branchResult = await branchApi.list({ page: 1, pageSize: 200 });
      setBranches(branchResult.data);
    } catch {
      setBranches([]);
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
      <div className="cg-entry-page">
        <p className="mb-0">Loading chit group...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Back to list</Link>
      </div>
    );
  }

  return (
    <div className="cg-entry-page">
      <Formik
        initialValues={initialValues}
        enableReinitialize
        validateOnBlur={false}
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({ values, setFieldValue, setValues, setErrors, setStatus, isSubmitting, status, setSubmitting }) => {
          const locked = readOnly || financialLocked;
          const fromTime = parseClock(values.auctionTime);
          const toTime = parseClock(values.auctionTimeTo);
          const meridian = fromTime.clock ? fromTime.meridian : toTime.clock ? toTime.meridian : 'AM';

          const syncSchedule = async (startDate: string, installments: string, chitType: string) => {
            const count = toNumber(installments);
            if (startDate && Number.isFinite(count) && count > 0) {
              await setFieldValue('groupEndDate', calcEndDate(startDate, count, chitType));
            }
            if (Number.isFinite(count) && count > 0 && !detail) {
              await setFieldValue('numberOfMembers', String(count));
              await setFieldValue('maximumMembers', String(count));
              const amount = calcInstallment(values.totalChitValue, String(count));
              if (amount) await setFieldValue('monthlySubscriptionAmount', amount);
            }
          };

          const saveForm = async () => {
            if (readOnly) return;
            const synced = { ...values };
            const members =
              toNumber(synced.numberOfMembers) > 0
                ? synced.numberOfMembers
                : synced.chitDurationMonths;
            synced.numberOfMembers = members;
            if (!(toNumber(synced.maximumMembers) > 0)) synced.maximumMembers = members;
            const installment = calcInstallment(synced.totalChitValue, members);
            if (installment) synced.monthlySubscriptionAmount = installment;
            if (synced.groupStartDate && toNumber(synced.chitDurationMonths) > 0) {
              synced.groupEndDate = calcEndDate(
                synced.groupStartDate,
                toNumber(synced.chitDurationMonths),
                synced.chitType
              );
            }

            const errors = entryErrors(synced);
            if (errors.length) {
              const message = errors.join('. ');
              setSuccessMessage(null);
              setStatus(message);
              notifyError(message);
              return;
            }

            await setValues(synced);
            setStatus(null);
            setSuccessMessage(null);
            setSubmitting(true);
            try {
              await persist(synced, synced.groupStatus || 'running', setFieldValue);
              notifySuccess('Chit group saved successfully.');
              navigate(LIST_PATH, { replace: true });
            } catch (err: unknown) {
              const message = apiErrorMessage(err, 'Unable to save chit group.');
              setStatus(message);
              notifyError(message);
            } finally {
              setSubmitting(false);
            }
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

          const setClock = async (field: 'auctionTime' | 'auctionTimeTo', clock: string, nextMeridian: string) => {
            await setFieldValue(field, toStoredTime(clock, nextMeridian));
          };

          return (
            <Form className="cg-entry-form">
              <BranchPrefill
                enabled={mode === 'create'}
                branchId={values.branchId}
                branches={branches}
                setFieldValue={setFieldValue}
              />
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <Users size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode label="Group Code" value={values.groupCode || uniqueCode.code} />
              </div>

              {successMessage ? <div className="cg-entry-alert cg-entry-alert--ok">{successMessage}</div> : null}
              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {financialLocked ? (
                <div className="cg-entry-alert cg-entry-alert--warn">
                  Financial settings are locked because transactions already exist for this group.
                </div>
              ) : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <Info size={15} aria-hidden="true" />
                  General Information
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Group Name" required>
                      <input
                        type="text"
                        value={values.groupName}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('groupName', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Chit Amount" required>
                      <input
                        type="text"
                        className="is-amount"
                        value={values.totalChitValue}
                        placeholder="0.00"
                        disabled={locked}
                        onChange={(event) => {
                          const next = event.target.value;
                          void setFieldValue('totalChitValue', next);
                          const members = values.numberOfMembers || values.chitDurationMonths;
                          const amount = calcInstallment(next, members);
                          if (amount) void setFieldValue('monthlySubscriptionAmount', amount);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="No.Of Instalments" required>
                      <input
                        type="text"
                        value={values.chitDurationMonths}
                        disabled={locked}
                        onChange={(event) => {
                          const next = event.target.value;
                          void setFieldValue('chitDurationMonths', next);
                          void syncSchedule(values.groupStartDate, next, values.chitType);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Reg. Number">
                      <input
                        type="text"
                        value={values.regNumber}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('regNumber', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Commencing Date" required>
                      <DateBox
                        value={values.groupStartDate}
                        disabled={readOnly}
                        onChange={(iso) => {
                          void setFieldValue('groupStartDate', iso);
                          void syncSchedule(iso, values.chitDurationMonths, values.chitType);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Termination Date" required>
                      <input type="text" value={toDisplayDate(values.groupEndDate)} disabled readOnly />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Branch" required>
                      <select
                        value={values.branchId}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('branchId', event.target.value)}
                      >
                        <option value="">Select</option>
                        {branches.map((branch) => (
                          <option key={branch.branchID} value={String(branch.branchID)}>
                            {branch.branchName}
                          </option>
                        ))}
                      </select>
                    </EntryRow>
                    <EntryRow label="Auction Type">
                      <select
                        value={values.chitType}
                        disabled={readOnly}
                        onChange={(event) => {
                          const next = event.target.value;
                          void setFieldValue('chitType', next);
                          void setFieldValue('auctionFrequency', next === 'Weekly' ? 'Weekly' : 'Monthly');
                          void syncSchedule(values.groupStartDate, values.chitDurationMonths, next);
                        }}
                      >
                        <option value="Monthly">Monthly</option>
                        <option value="Weekly">Weekly</option>
                        <option value="Daily">Daily</option>
                      </select>
                    </EntryRow>
                    <EntryRow label="P. O. In ATO">
                      <input
                        type="text"
                        value={values.psoNumber}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('psoNumber', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Reg. Date" required>
                      <DateBox
                        value={values.regDate}
                        disabled={readOnly}
                        onChange={(iso) => void setFieldValue('regDate', iso)}
                      />
                    </EntryRow>
                    <EntryRow label="Chit Series">
                      <input
                        type="text"
                        value={values.chitSeries}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('chitSeries', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Chit No">
                      <input
                        type="text"
                        value={values.chitNo}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('chitNo', event.target.value)}
                      />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Building2 size={15} aria-hidden="true" />
                  Company Information
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Company Chit No." required>
                      <input
                        type="text"
                        className="is-amount"
                        value={values.companyChitNo}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('companyChitNo', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="No Auction Instalment" required>
                      <input
                        type="text"
                        value={values.noAuctionInstalment}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('noAuctionInstalment', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Company Commission (%)" required>
                      <input
                        type="text"
                        className="is-amount"
                        value={values.commissionPercentage}
                        disabled={locked}
                        onChange={(event) => void setFieldValue('commissionPercentage', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Max Celling In (%)">
                      <input
                        type="text"
                        className="is-amount"
                        value={values.maxCeilingPercent}
                        disabled={locked}
                        onChange={(event) => void setFieldValue('maxCeilingPercent', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Penalty for NPS (%)" required>
                      <input
                        type="text"
                        className="is-amount"
                        value={values.penaltyNpsPercent}
                        disabled={locked}
                        onChange={(event) => {
                          void setFieldValue('penaltyNpsPercent', event.target.value);
                          void setFieldValue('latePaymentPenalty', event.target.value);
                        }}
                      />
                    </EntryRow>
                    <EntryRow label="Penalty for PS(%)" required>
                      <input
                        type="text"
                        className="is-amount"
                        value={values.penaltyPsPercent}
                        disabled={locked}
                        onChange={(event) => void setFieldValue('penaltyPsPercent', event.target.value)}
                      />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-checks">
                    {(
                      [
                        ['roundDividend', 'Do You Want to Round the Dividend Amount'],
                        ['accountPostingAll', 'Do You Want to Account Posting of All Transactions'],
                        ['accountPostingAuction', 'Do You Want to Account Posting Auction Details'],
                        ['accountPostingPayments', 'Do You Want to Account Posting Payments Details'],
                        ['accountPostingReceipts', 'Do You Want to Account Posting Receipts Details'],
                      ] as const
                    ).map(([name, label]) => (
                      <label className="cg-entry-check" key={name}>
                        <input
                          type="checkbox"
                          checked={Boolean(values[name])}
                          disabled={readOnly}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            void setFieldValue(name, event.target.checked)
                          }
                        />
                        <span className="cg-entry-switch" aria-hidden="true" />
                        <span className="cg-entry-check-text">{label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Gavel size={15} aria-hidden="true" />
                  Auction Information
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Auctions Per Month">
                      <input
                        type="text"
                        className="is-amount"
                        value={values.auctionsPerMonth}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('auctionsPerMonth', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Auction Day & Week No.">
                      <span className="cg-entry-inline">
                        <select
                          value={values.auctionDay}
                          disabled={readOnly}
                          onChange={(event) => void setFieldValue('auctionDay', event.target.value)}
                        >
                          {DAYS.map((day) => (
                            <option key={day} value={day}>
                              {day}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          className="cg-entry-week"
                          value={values.auctionWeekNo}
                          disabled={readOnly}
                          onChange={(event) => void setFieldValue('auctionWeekNo', event.target.value)}
                        />
                        <button
                          type="button"
                          className="cg-entry-plus"
                          disabled={readOnly}
                          aria-label="Next auction week"
                          onClick={() => {
                            const current = Number(values.auctionWeekNo) || 0;
                            const next = current >= 5 ? 1 : current + 1;
                            void setFieldValue('auctionWeekNo', String(next));
                          }}
                        >
                          <Plus size={14} />
                        </button>
                      </span>
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Inst. Amount" required>
                      <input
                        type="text"
                        className="is-amount"
                        value={values.monthlySubscriptionAmount}
                        placeholder="0.00"
                        disabled={locked}
                        onChange={(event) =>
                          void setFieldValue('monthlySubscriptionAmount', event.target.value)
                        }
                      />
                    </EntryRow>
                    <EntryRow label="Acn.Time From" required>
                      <span className="cg-entry-inline cg-entry-time">
                        <TimeBox
                          value={values.auctionTime}
                          disabled={readOnly}
                          onChange={(clock) => void setClock('auctionTime', clock, meridian)}
                        />
                        <span>TO</span>
                        <TimeBox
                          value={values.auctionTimeTo}
                          disabled={readOnly}
                          onChange={(clock) => void setClock('auctionTimeTo', clock, meridian)}
                        />
                        <select
                          value={meridian}
                          disabled={readOnly}
                          onChange={(event) => {
                            const next = event.target.value;
                            if (fromTime.clock) void setClock('auctionTime', fromTime.clock, next);
                            if (toTime.clock) void setClock('auctionTimeTo', toTime.clock, next);
                          }}
                        >
                          <option value="AM">AM</option>
                          <option value="PM">PM</option>
                        </select>
                      </span>
                    </EntryRow>
                  </div>
                </div>
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <Landmark size={15} aria-hidden="true" />
                  F.D.R Information
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="F.D.R. Number">
                      <input
                        type="text"
                        value={values.fdrNumber}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('fdrNumber', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="F.D.R. Amount">
                      <input
                        type="text"
                        className="is-amount"
                        value={values.fdrAmount}
                        placeholder="0.00"
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('fdrAmount', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="F.D.R. Maturity Amount">
                      <input
                        type="text"
                        className="is-amount"
                        value={values.fdrMaturityAmount}
                        placeholder="0.00"
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('fdrMaturityAmount', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Interest Period">
                      <select
                        value={values.fdrInterestPeriod}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('fdrInterestPeriod', event.target.value)}
                      >
                        <option value="Monthly">Monthly</option>
                        <option value="Quarterly">Quarterly</option>
                        <option value="Half-Yearly">Half-Yearly</option>
                        <option value="Yearly">Yearly</option>
                      </select>
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="F.D.R. Date">
                      <DateBox
                        value={values.fdrDate}
                        disabled={readOnly}
                        onChange={(iso) => void setFieldValue('fdrDate', iso)}
                      />
                    </EntryRow>
                    <EntryRow label="Rate Of Interest">
                      <input
                        type="text"
                        value={values.fdrRateOfInterest}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('fdrRateOfInterest', event.target.value)}
                      />
                    </EntryRow>
                    <EntryRow label="Maturity Date">
                      <DateBox
                        value={values.fdrMaturityDate}
                        disabled={readOnly}
                        onChange={(iso) => void setFieldValue('fdrMaturityDate', iso)}
                      />
                    </EntryRow>
                    <EntryRow label="Bank Name">
                      <input
                        type="text"
                        value={values.fdrBankName}
                        disabled={readOnly}
                        onChange={(event) => void setFieldValue('fdrBankName', event.target.value)}
                      />
                    </EntryRow>
                  </div>
                </div>
              </section>

              <div className="cg-entry-actions">
                <label className="cg-entry-check cg-entry-whatsapp">
                  <input
                    type="checkbox"
                    checked={Boolean(values.showOnWebsite)}
                    disabled={readOnly}
                    onChange={(event) => void setFieldValue('showOnWebsite', event.target.checked)}
                  />
                  <span className="cg-entry-switch" aria-hidden="true" />
                  <span className="cg-entry-check-text">Show on website</span>
                </label>
                <label className="cg-entry-check cg-entry-whatsapp">
                  <input
                    type="checkbox"
                    checked={Boolean(values.sendSms)}
                    disabled={readOnly}
                    onChange={(event) => void setFieldValue('sendSms', event.target.checked)}
                  />
                  <span className="cg-entry-switch" aria-hidden="true" />
                  <MessageCircle size={15} aria-hidden="true" />
                  <span className="cg-entry-check-text">Send Whatsapps to Customer</span>
                </label>
                <div className="cg-entry-buttons">
                  {readOnly || !canSave ? null : (
                    <button
                      type="button"
                      className="cg-entry-save"
                      disabled={isSubmitting}
                      onClick={() => void saveForm()}
                    >
                      {isSubmitting ? <Loader2 size={14} className="cg-entry-spin" /> : <Save size={14} />}
                      {isSubmitting ? 'Saving' : 'Save'}
                    </button>
                  )}
                  <button type="button" className="cg-entry-cancel" onClick={handleCancel}>
                    <X size={14} />
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
                    <List size={14} />
                    Go To List
                  </button>
                </div>
              </div>
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
