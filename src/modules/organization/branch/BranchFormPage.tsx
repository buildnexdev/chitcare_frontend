/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the branch form page for the organization branch.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Building2, List, Pencil, Printer, Wallet, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import * as Yup from 'yup';
import { AuditMeta, MultiSelectDropdown } from '../../../components/ui';
import { printTransactionSlip } from '../../../components/transactions/printTransactionSlip';
import TxnEntryActions from '../../../components/transactions/TxnEntryActions';
import { finishTxnSave, useTxnSaveMode } from '../../../components/transactions/txnSaveMode';
import { getApiMessage } from '../../../services/apiEnvelope';
import {
  branchApi,
  branchRecordToForm,
  emptyBranchForm,
  type BranchAccountOption,
  type BranchFormValues,
  type BranchManager,
  type BranchRecord,
} from '../../../services/branchService';
import '../../../styles/chit-group-entry.css';
import '../../../styles/chit-group-list.css';
import '../../../styles/enrollment-list.css';
import '../../../styles/legal-entry.css';
import '../../../styles/master-crud.css';
import '../../../styles/member-receipt.css';
import '../../../styles/receipt-entry.css';
import { EntryError, EntryRow } from '../../suiteFileMasters/legalEntry';
import { useEntryPermission } from '../../../permissions/useEntryPermission';
import {
  SuitFileEntrySide,
  SuitFileEntryState,
  SuitFileEntryTitle,
} from '../../suiteFileMasters/suitFileEntry';
import './branch-ui.css';

const LIST_PATH = '/organization/branch-management';
const ACCOUNT_IDS_MAX = 150;

/*
 * This function is used to define the joinIds type.
*/
const joinIds = (values: Array<string | undefined>) =>
  values
    .map((item) => (item ?? '').trim())
    .filter(Boolean)
    .join(',');

/*
 * This function is used to define the fitsAccountColumn type.
*/
const fitsAccountColumn = (value: Array<string | undefined> | undefined) =>
  joinIds(value ?? []).length <= ACCOUNT_IDS_MAX;

const schema = Yup.object({
  branchName: Yup.string()
    .trim()
    .required('Branch name is required')
    .min(2, 'Branch name must be at least 2 characters')
    .max(150, 'Branch name must be at most 150 characters'),
  branchCode: Yup.string()
    .trim()
    .required('Branch code is required')
    .max(20, 'Branch code must be at most 20 characters')
    .matches(/^[A-Za-z0-9][A-Za-z0-9\-_/]*$/, 'Use letters, digits, - _ or / only'),
  branchAddressLine1: Yup.string().trim().max(255, 'Address must be at most 255 characters'),
  branchAddressLine2: Yup.string().trim().max(255, 'Address must be at most 255 characters'),
  branchAddressLine3: Yup.string().trim().max(255, 'Address must be at most 255 characters'),
  branchPincode: Yup.string()
    .trim()
    .required('Pin code is required')
    .matches(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pin code'),
  branchCity: Yup.string().trim().max(100, 'City must be at most 100 characters'),
  branchDistrict: Yup.string().trim().max(100, 'District must be at most 100 characters'),
  branchState: Yup.string().trim().max(100, 'State must be at most 100 characters'),
  branchCountry: Yup.string().trim().max(100, 'Country must be at most 100 characters'),
  branchPhoneNumber: Yup.string()
    .trim()
    .matches(/^\d{10}$/, 'Phone must be exactly 10 digits'),
  branchMailId: Yup.string()
    .trim()
    .email('Enter a valid email address')
    .max(255, 'Email must be at most 255 characters'),
  bankAccountIds: Yup.array()
    .of(Yup.string())
    .test('fits', 'Too many bank accounts selected', fitsAccountColumn),
  branchAccountIds: Yup.array()
    .of(Yup.string())
    .test('fits', 'Too many branch accounts selected', fitsAccountColumn),
});

/*
 * This function is used to define the LookupStatus type.
*/
type LookupStatus = 'idle' | 'loading' | 'done' | 'error';

/*
 * This function is used to define the PincodeAutoFill type.
*/
function PincodeAutoFill({
  branchName,
  branchCode,
  pincode,
  disabled,
  setValues,
  onStatusChange,
}: {
  branchName: string;
  branchCode: string;
  pincode: string;
  disabled?: boolean;
  setValues: FormikHelpers<BranchFormValues>['setValues'];
  onStatusChange?: (status: LookupStatus) => void;
}) {
  const [status, setStatus] = useState<LookupStatus>('idle');

  useEffect(() => {
    onStatusChange?.(status);
  }, [status, onStatusChange]);
  const [message, setMessage] = useState<string | null>(null);
  const lastFetched = useRef('');

  useEffect(() => {
    if (disabled) return;
    const nameOk = branchName.trim().length > 0;
    const codeOk = branchCode.trim().length > 0;
    const pin = pincode.trim();
    const pinOk = /^\d{6}$/.test(pin);

    if (!nameOk || !codeOk || !pinOk) {
      setStatus('idle');
      setMessage(null);
      return;
    }

    if (lastFetched.current === pin) return;

    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        setStatus('loading');
        setMessage('Fetching location from pincode…');
        try {
          const result = await branchApi.lookupPincode(pin);
          if (cancelled) return;
          lastFetched.current = pin;
          await setValues((current) => ({
            ...current,
            branchCity: result.city || result.area || '',
            branchDistrict: result.district || '',
            branchState: result.state || '',
            branchCountry: result.country || 'India',
          }));
          setStatus('done');
          setMessage('City, district, state and country filled from pincode.');
        } catch (err: unknown) {
          if (cancelled) return;
          lastFetched.current = pin;
          setStatus('error');
          setMessage(
            `${getApiMessage(err, 'Unable to fetch pincode details.')} Enter city, district, state and country manually.`
          );
        }
      })();
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [branchName, branchCode, pincode, disabled, setValues]);

  if (!message) return null;

  return (
    <div className={`br-pin-status is-${status}`} role="status">
      {status === 'loading' ? (
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
      ) : null}
      {message}
    </div>
  );
}

/*
 * This function is used to define the BranchFormPage type.
*/
export default function BranchFormPage() {
  const { branchID } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const branchId = branchID ? Number(branchID) : null;
  const isEdit = branchId !== null && !Number.isNaN(branchId);
  const readOnly = isEdit && location.pathname.endsWith('/view');
  const { canEdit } = useEntryPermission(isEdit && !readOnly);

  const [initialValues, setInitialValues] = useState<BranchFormValues>(emptyBranchForm());
  const [auditRecord, setAuditRecord] = useState<BranchRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [managers, setManagers] = useState<BranchManager[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BranchAccountOption[]>([]);
  const [branchAccounts, setBranchAccounts] = useState<BranchAccountOption[]>([]);
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>('idle');
  const [lookupKey, setLookupKey] = useState(0);
  const handleLookupStatus = useCallback((status: LookupStatus) => setLookupStatus(status), []);
  const manualLocation = !readOnly && lookupStatus === 'error';
  const saveMode = useTxnSaveMode();
  const printEntry = useRef<() => void>(() => undefined);

  const title = readOnly ? 'View Branch' : isEdit ? 'Edit Branch Entry' : 'Branch Entry';

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const [managerResult, accountResult] = await Promise.all([
          branchApi.managers().catch(() => ({ data: [] as BranchManager[] })),
          branchApi.accountOptions().catch(() => ({
            bankAccounts: [] as BranchAccountOption[],
            branchAccounts: [] as BranchAccountOption[],
          })),
        ]);

        if (cancelled) return;
        setManagers(managerResult.data ?? []);
        setBankAccounts(accountResult.bankAccounts ?? []);
        setBranchAccounts(accountResult.branchAccounts ?? []);

        if (isEdit && branchId !== null) {
          const record = await branchApi.get(branchId);
          if (!cancelled) {
            setInitialValues(branchRecordToForm(record));
            setAuditRecord(record);
          }
        } else if (!cancelled) {
          setAuditRecord(null);
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load branch.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, branchId]);

  const bankOptions = useMemo(() => {
    const source = bankAccounts.length > 0 ? bankAccounts : branchAccounts;
    return source.map((item) => ({
      value: String(item.accountId),
      label: item.label || item.accountName,
    }));
  }, [bankAccounts, branchAccounts]);

  const branchAccountOptions = useMemo(
    () =>
      branchAccounts.map((item) => ({
        value: String(item.accountId),
        label: item.label || item.accountName,
      })),
    [branchAccounts]
  );

  const formValues = useMemo<BranchFormValues>(() => {
    const resolveStoredIds = (stored: string[], options: BranchAccountOption[]) => {
      if (!stored.length) return [] as string[];
      return stored
        .map((token) => {
          if (options.some((item) => String(item.accountId) === token)) return token;
          const byName = options.find(
            (item) =>
              item.accountName === token ||
              item.label === token ||
              item.accountCode === token ||
              `${item.accountCode} — ${item.accountName}` === token
          );
          return byName ? String(byName.accountId) : token;
        })
        .filter(Boolean);
    };
    return {
      ...initialValues,
      bankAccountIds: resolveStoredIds(initialValues.bankAccountIds, bankAccounts),
      branchAccountIds: resolveStoredIds(initialValues.branchAccountIds, branchAccounts),
    };
  }, [initialValues, bankAccounts, branchAccounts]);

  const buildPayload = (values: BranchFormValues) => ({
    branchCode: values.branchCode.trim(),
    branchName: values.branchName.trim(),
    branchPhoneNumber: values.branchPhoneNumber.trim() || null,
    branchMailId: values.branchMailId.trim() || null,
    branchAddressLine1: values.branchAddressLine1.trim() || null,
    branchAddressLine2: values.branchAddressLine2.trim() || null,
    branchAddressLine3: values.branchAddressLine3.trim() || null,
    branchPincode: values.branchPincode.trim() || null,
    branchCity: values.branchCity.trim() || null,
    branchState: values.branchState.trim() || null,
    branchCountry: values.branchCountry.trim() || 'India',
    branchDistrict: values.branchDistrict.trim() || null,
    branchAccount: joinIds(values.branchAccountIds) || null,
    bankAccount: joinIds(values.bankAccountIds) || null,
    branchManagerID: values.branchManagerID || null,
    isActive: values.isActive,
    isPublish: true,
  });

  if (loading || loadError) {
    return (
      <SuitFileEntryState
        loading={loading}
        error={loadError}
        label="Loading branch…"
      />
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <Formik
        initialValues={formValues}
        enableReinitialize
        validationSchema={schema}
        onSubmit={async (values, helpers) => {
          if (readOnly) return;
          helpers.setStatus(null);
          const mode = saveMode.take();
          const payload = buildPayload(values);
          try {
            if (isEdit && branchId) {
              await branchApi.update(branchId, payload);
              await finishTxnSave({
                mode,
                isEdit: true,
                flash: 'Branch updated successfully.',
                listPath: LIST_PATH,
                navigate,
                print: () => printEntry.current(),
              });
              return;
            }
            await branchApi.create(payload);
            await finishTxnSave({
              mode,
              isEdit: false,
              flash: 'Branch saved successfully.',
              listPath: LIST_PATH,
              navigate,
              print: () => printEntry.current(),
              resetForNew: () => {
                helpers.resetForm({ values: emptyBranchForm() });
                setLookupStatus('idle');
                setLookupKey((current) => current + 1);
              },
            });
          } catch (err: unknown) {
            helpers.setStatus(getApiMessage(err, 'Unable to save branch.'));
          } finally {
            helpers.setSubmitting(false);
          }
        }}
      >
        {({ values, setFieldValue, setValues, isSubmitting, status, submitForm }) => {
          const manager = managers.find(
            (item) => String(item.userID) === String(values.branchManagerID)
          );
          const place = [values.branchCity, values.branchDistrict, values.branchState]
            .map((item) => item.trim())
            .filter(Boolean)
            .join(', ');
          const accountLabel = (
            ids: string[],
            options: Array<{ value: string; label: string }>
          ) =>
            ids
              .map((id) => options.find((item) => item.value === id)?.label || id)
              .join(', ');

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<Building2 size={18} aria-hidden="true" />}
                title={title}
                entity="branch"
                codeLabel="Branch Code"
                recordId={branchId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <Building2 size={15} aria-hidden="true" />
                      Branch Details
                    </h3>
                    <div className="ut-entry-pair">
                      <EntryRow label="Branch Name" required>
                        <Field
                          name="branchName"
                          maxLength={150}
                          placeholder="e.g. Coimbatore Main"
                          disabled={readOnly}
                        />
                        <EntryError name="branchName" />
                      </EntryRow>
                      <EntryRow label="Branch Code" required>
                        <Field name="branchCode">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              id="branchCode"
                              className="text-uppercase"
                              placeholder="e.g. BR-002"
                              maxLength={20}
                              disabled={readOnly}
                              onChange={(event) =>
                                void setFieldValue(
                                  'branchCode',
                                  event.target.value.toUpperCase().replace(/\s+/g, '')
                                )
                              }
                              onBlur={field.onBlur}
                            />
                          )}
                        </Field>
                        <EntryError name="branchCode" />
                      </EntryRow>
                      <EntryRow label="Address 1">
                        <Field
                          name="branchAddressLine1"
                          maxLength={255}
                          placeholder="Door no, street"
                          disabled={readOnly}
                        />
                        <EntryError name="branchAddressLine1" />
                      </EntryRow>
                      <EntryRow label="Address 2">
                        <Field
                          name="branchAddressLine2"
                          maxLength={255}
                          placeholder="Area, locality"
                          disabled={readOnly}
                        />
                        <EntryError name="branchAddressLine2" />
                      </EntryRow>
                      <EntryRow label="Address 3">
                        <Field
                          name="branchAddressLine3"
                          maxLength={255}
                          placeholder="Landmark"
                          disabled={readOnly}
                        />
                        <EntryError name="branchAddressLine3" />
                      </EntryRow>
                      <EntryRow label="Phone">
                        <Field name="branchPhoneNumber">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              id="branchPhoneNumber"
                              type="tel"
                              inputMode="numeric"
                              placeholder="10-digit mobile number"
                              maxLength={10}
                              disabled={readOnly}
                              onChange={(event) =>
                                void setFieldValue(
                                  'branchPhoneNumber',
                                  event.target.value.replace(/\D/g, '').slice(0, 10)
                                )
                              }
                              onBlur={field.onBlur}
                            />
                          )}
                        </Field>
                        <EntryError name="branchPhoneNumber" />
                      </EntryRow>
                      <EntryRow label="City">
                        <Field
                          name="branchCity"
                          maxLength={100}
                          placeholder={manualLocation ? 'Enter city' : 'Auto-filled'}
                          readOnly={!manualLocation}
                          disabled={readOnly}
                        />
                        <EntryError name="branchCity" />
                      </EntryRow>
                      <EntryRow label="District">
                        <Field
                          name="branchDistrict"
                          maxLength={100}
                          placeholder={manualLocation ? 'Enter district' : 'Auto-filled'}
                          readOnly={!manualLocation}
                          disabled={readOnly}
                        />
                        <EntryError name="branchDistrict" />
                      </EntryRow>
                      <EntryRow label="State">
                        <Field
                          name="branchState"
                          maxLength={100}
                          placeholder={manualLocation ? 'Enter state' : 'Auto-filled'}
                          readOnly={!manualLocation}
                          disabled={readOnly}
                        />
                        <EntryError name="branchState" />
                      </EntryRow>
                      <EntryRow label="Country">
                        <Field
                          name="branchCountry"
                          maxLength={100}
                          placeholder={manualLocation ? 'Enter country' : 'Auto-filled'}
                          readOnly={!manualLocation}
                          disabled={readOnly}
                        />
                        <EntryError name="branchCountry" />
                      </EntryRow>
                      <EntryRow label="Pin Code" required>
                        <Field name="branchPincode">
                          {({
                            field,
                          }: {
                            field: {
                              name: string;
                              value: string;
                              onBlur: (event: ChangeEvent<HTMLInputElement>) => void;
                            };
                          }) => (
                            <input
                              {...field}
                              id="branchPincode"
                              inputMode="numeric"
                              placeholder="6-digit pin code"
                              maxLength={6}
                              disabled={readOnly}
                              onChange={(event) =>
                                void setFieldValue(
                                  'branchPincode',
                                  event.target.value.replace(/\D/g, '').slice(0, 6)
                                )
                              }
                              onBlur={field.onBlur}
                            />
                          )}
                        </Field>
                        <EntryError name="branchPincode" />
                        <PincodeAutoFill
                          key={lookupKey}
                          branchName={values.branchName}
                          branchCode={values.branchCode}
                          pincode={values.branchPincode}
                          disabled={readOnly}
                          setValues={setValues}
                          onStatusChange={handleLookupStatus}
                        />
                      </EntryRow>
                      <EntryRow label="Email">
                        <Field
                          name="branchMailId"
                          type="email"
                          maxLength={255}
                          placeholder="branch@example.com"
                          disabled={readOnly}
                        />
                        <EntryError name="branchMailId" />
                      </EntryRow>
                      <EntryRow label="Branch Manager">
                        <Field as="select" name="branchManagerID" disabled={readOnly}>
                          <option value="">Select manager</option>
                          {managers.map((item) => (
                            <option key={item.userID} value={item.userID}>
                              {item.fullName}
                              {item.employeeCode ? ` (${item.employeeCode})` : ''}
                              {item.designation ? ` — ${item.designation}` : ''}
                            </option>
                          ))}
                        </Field>
                      </EntryRow>
                      <div className="cg-entry-row">
                        <span className="cg-entry-label">Status</span>
                        <span className="cg-entry-colon">:</span>
                        <span className="cg-entry-control">
                          <label className="cg-entry-check">
                            <Field type="checkbox" name="isActive" disabled={readOnly} />
                            <span className="cg-entry-switch" aria-hidden="true" />
                            <span className="cg-entry-check-text">
                              {values.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </label>
                        </span>
                      </div>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <Wallet size={15} aria-hidden="true" />
                      Accounts
                    </h3>
                    <div className="ut-entry-pair">
                      <div className="cg-entry-row">
                        <span className="cg-entry-label">Bank Account</span>
                        <span className="cg-entry-colon">:</span>
                        <span className="cg-entry-control">
                          <MultiSelectDropdown
                            options={bankOptions}
                            value={values.bankAccountIds}
                            onChange={(next) => void setFieldValue('bankAccountIds', next)}
                            placeholder="Select bank accounts"
                            disabled={readOnly}
                          />
                          <EntryError name="bankAccountIds" />
                        </span>
                      </div>
                      <div className="cg-entry-row">
                        <span className="cg-entry-label">Branch Account</span>
                        <span className="cg-entry-colon">:</span>
                        <span className="cg-entry-control">
                          <MultiSelectDropdown
                            options={branchAccountOptions}
                            value={values.branchAccountIds}
                            onChange={(next) => void setFieldValue('branchAccountIds', next)}
                            placeholder="Select branch accounts"
                            disabled={readOnly}
                          />
                          <EntryError name="branchAccountIds" />
                        </span>
                      </div>
                    </div>
                  </section>
                </div>

                <SuitFileEntrySide
                  sections={[
                    {
                      title: 'Branch Information',
                      lines: [
                        ['Name', values.branchName.trim() || 'New branch'],
                        ['Code', values.branchCode.trim()],
                        ['Status', values.isActive ? 'Active' : 'Inactive'],
                        ['Location', place],
                        ['Pin Code', values.branchPincode],
                        ['Country', values.branchCountry],
                        ['Manager', manager?.fullName || ''],
                        ['Phone', values.branchPhoneNumber],
                        ['Email', values.branchMailId],
                        ['Bank A/c', accountLabel(values.bankAccountIds, bankOptions)],
                        ['Branch A/c', accountLabel(values.branchAccountIds, branchAccountOptions)],
                      ],
                    },
                  ]}
                >
                  {auditRecord ? (
                    <AuditMeta
                      id={auditRecord.branchID}
                      isActive={values.isActive}
                      isPublish={auditRecord.isPublish ?? values.isPublish}
                      createdBy={auditRecord.createdByName ?? auditRecord.createdBy}
                      createdOn={auditRecord.createdAt}
                      updatedBy={auditRecord.updatedByName ?? auditRecord.updatedBy}
                      updatedOn={auditRecord.updatedAt}
                      branchId={auditRecord.branchID}
                    />
                  ) : (
                    <AuditMeta isActive={values.isActive} isPublish={values.isPublish} />
                  )}
                </SuitFileEntrySide>
              </div>

              {(() => {
                printEntry.current = () =>
                  printTransactionSlip(title, [
                    ['Branch Name', values.branchName],
                    ['Branch Code', values.branchCode],
                    ['Address 1', values.branchAddressLine1],
                    ['Address 2', values.branchAddressLine2],
                    ['Address 3', values.branchAddressLine3],
                    ['City', values.branchCity],
                    ['District', values.branchDistrict],
                    ['State', values.branchState],
                    ['Country', values.branchCountry],
                    ['Pin Code', values.branchPincode],
                    ['Phone', values.branchPhoneNumber],
                    ['Email', values.branchMailId],
                    ['Manager', manager?.fullName || ''],
                    ['Status', values.isActive ? 'Active' : 'Inactive'],
                    ['Bank Account', accountLabel(values.bankAccountIds, bankOptions)],
                    ['Branch Account', accountLabel(values.branchAccountIds, branchAccountOptions)],
                  ]);
                return null;
              })()}

              {readOnly ? (
                <div className="cg-entry-actions">
                  <div className="cg-entry-buttons">
                    <button
                      type="button"
                      className="cg-entry-print"
                      onClick={() => printEntry.current()}
                    >
                      <Printer size={15} />
                      Print
                    </button>
                    <button type="button" className="cg-entry-cancel" onClick={() => navigate(LIST_PATH)}>
                      <X size={15} />
                      Cancel
                    </button>
                    <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
                      <List size={14} />
                      Go To List
                    </button>
                    {branchId && canEdit ? (
                      <button
                        type="button"
                        className="cg-entry-save"
                        onClick={() => navigate(`${LIST_PATH}/${branchId}/edit`)}
                      >
                        <Pencil size={15} />
                        Edit
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : (
                <TxnEntryActions
                  isSubmitting={isSubmitting}
                  saveLabel={isEdit ? 'Update' : 'Save'}
                  listPath={LIST_PATH}
                  onPrint={() => printEntry.current()}
                  isEdit={isEdit}
                  saveMode={saveMode}
                  submitForm={submitForm}
                />
              )}
            </Form>
          );
        }}
      </Formik>
    </div>
  );
}
