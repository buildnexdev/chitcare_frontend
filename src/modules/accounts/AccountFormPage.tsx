/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account form page for the accounts.
 */
import { Formik, Form, Field, getIn, useFormikContext, type FieldProps } from 'formik';
import { List, MapPin, Save, WalletCards, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import EntryUniqueCode from '../../components/layout/EntryUniqueCode';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  accountGroupApi,
  type AccountGroupRecord,
} from '../../services/accountGroupService';
import {
  accountApi,
  buildAccountEntryPayload,
  detailToAccountEntry,
  emptyAccountEntry,
  TAX_TYPES,
  type AccountDetail,
  type AccountEntryBranchRow,
  type AccountEntryValues,
} from '../../services/accountService';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { useEntryPermission } from '../../permissions/useEntryPermission';
import '../../styles/chit-group-entry.css';
import '../../styles/account-entry.css';
import '../../styles/list-views.css';

const LIST_PATH = '/masters/accounts';

/*
 * This function is used to define the FormMode type.
*/
type FormMode = 'create' | 'edit' | 'view';

/*
 * This function is used to define the AccountFormPageProps type.
*/
type AccountFormPageProps = {
  mode: FormMode;
  accountId?: number;
};

/*
 * This function is used to define the optionalPattern type.
*/
const optionalPattern = (re: RegExp, message: string) =>
  Yup.string()
    .trim()
    .nullable()
    .test('pattern', message, (value) => !value || re.test(value));

const schema = Yup.object({
  accountName: Yup.string()
    .trim()
    .required('Account name is required')
    .min(2, 'Enter at least 2 characters')
    .max(100, 'Maximum 100 characters'),
  accountGroupId: Yup.string().required('Account group is required'),
  accessMode: Yup.string().oneOf(['All', 'Limited']).required(),
  personName: optionalPattern(/^[A-Za-z][A-Za-z .'-]{1,99}$/, 'Enter a valid person name'),
  pincode: optionalPattern(/^[1-9]\d{5}$/, 'Enter a valid 6-digit pin code'),
  phone: optionalPattern(/^\d{10,12}$/, 'Enter a valid 10–12 digit phone number'),
  email: Yup.string().trim().email('Enter a valid email').nullable(),
  panNo: optionalPattern(/^[A-Z]{5}\d{4}[A-Z]$/, 'Enter a valid PAN (e.g. ABCDE1234F)'),
  branchRows: Yup.array().when('accessMode', {
    is: 'Limited',
    then: (branchSchema) =>
      branchSchema.test(
        'one-selected',
        'Select at least one branch for limited access',
        (rows) => (rows ?? []).some((row) => Boolean((row as AccountEntryBranchRow).selected))
      ),
    otherwise: (branchSchema) => branchSchema,
  }),
});

/*
 * This function is used to define the toBranchRows type.
*/
const toBranchRows = (branches: BranchRecord[]): AccountEntryBranchRow[] =>
  branches.map((branch) => ({
    branchId: branch.branchID,
    branchName: branch.branchName,
    branchCode: branch.branchCode ?? '',
    selected: false,
    openingBalance: '0',
    balanceType: 'Dr',
  }));

const YES_NO = ['Yes', 'No'] as const;

/*
 * This function is used to define the EntryRow type.
*/
function EntryRow({
  label,
  required,
  wide,
  asDiv,
  children,
}: {
  label: string;
  required?: boolean;
  wide?: boolean;
  asDiv?: boolean;
  children: ReactNode;
}) {
  const content = (
    <>
      <span className="cg-entry-label">
        {label}
        {required ? <em>*</em> : null}
      </span>
      <span className="cg-entry-colon">:</span>
      <span className={`cg-entry-control${wide ? ' is-wide' : ''}`}>{children}</span>
    </>
  );
  if (asDiv) return <div className="cg-entry-row">{content}</div>;
  return <label className="cg-entry-row">{content}</label>;
}

/*
 * This function is used to define the FieldError type.
*/
function FieldError({ name }: { name: string }) {
  const { errors, touched } = useFormikContext<AccountEntryValues>();
  const error = getIn(errors, name);
  if (!error || !getIn(touched, name)) return null;
  return <div className="gr-field-error">{String(error)}</div>;
}

/*
 * This function is used to define the AccountFormPage type.
*/
export default function AccountFormPage({ mode, accountId }: AccountFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';
  const { canSave } = useEntryPermission(mode === 'edit');

  const [groups, setGroups] = useState<AccountGroupRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [detail, setDetail] = useState<AccountDetail | null>(null);
  const [lookupsReady, setLookupsReady] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);

  const title =
    mode === 'view' ? 'VIEW ACCOUNT' : mode === 'edit' ? 'EDIT ACCOUNT' : 'ACCOUNT CREATION';

  const loadLookups = useCallback(async () => {
    try {
      const [groupResult, branchResult] = await Promise.all([
        accountGroupApi.list({ page: 1, pageSize: 200, status: 'Active' }),
        branchApi.list({ page: 1, pageSize: 200 }),
      ]);
      setGroups(groupResult.data ?? []);
      setBranches(branchResult.data ?? []);
    } catch {
      setGroups([]);
      setBranches([]);
    } finally {
      setLookupsReady(true);
    }
  }, []);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || !accountId || Number.isNaN(accountId)) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setLoadError(null);
    void (async () => {
      try {
        const data = await accountApi.get(accountId);
        if (!cancelled) setDetail(data);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load account.'));
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accountId, isEdit]);

  const initialValues = useMemo((): AccountEntryValues => {
    if (detail && branches.length) {
      return detailToAccountEntry(detail, branches);
    }
    return {
      ...emptyAccountEntry(),
      branchRows: toBranchRows(branches),
    };
  }, [detail, branches]);

  if (loading || !lookupsReady || (isEdit && !detail && !loadError)) {
    return (
      <div className="cg-entry-page account-entry-page">
        <p className="mb-0">Loading account...</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="cg-entry-page account-entry-page">
        <div className="cg-entry-alert">{loadError}</div>
        <Link to={LIST_PATH}>Go To List</Link>
      </div>
    );
  }

  return (
    <div className="cg-entry-page account-entry-page">
      <Formik
        enableReinitialize
        initialValues={initialValues}
        validationSchema={schema}
        validateOnBlur
        validateOnChange={false}
        onSubmit={() => undefined}
      >
        {({
          values,
          setFieldValue,
          validateForm,
          setTouched,
          setStatus,
          setSubmitting,
          isSubmitting,
          status,
          dirty,
        }) => {
          const saveAccount = async () => {
            if (readOnly) return;
            setStatus(null);
            const formErrors = await validateForm();
            const errorFields = Object.keys(formErrors);
            if (errorFields.length > 0) {
              await setTouched(
                Object.fromEntries(errorFields.map((field) => [field, true])),
                false
              );
              setStatus(
                `Please fix ${errorFields.length} highlighted field${errorFields.length > 1 ? 's' : ''} before saving.`
              );
              window.setTimeout(() => {
                document
                  .querySelector('.gr-field-error')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }, 0);
              return;
            }

            setSubmitting(true);
            try {
              const payload = buildAccountEntryPayload(values);
              if (mode === 'edit' && accountId) {
                await accountApi.update(accountId, payload);
                navigate(LIST_PATH, {
                  state: { flash: `Account "${values.accountName.trim()}" updated successfully.` },
                });
              } else {
                await accountApi.create(payload);
                navigate(LIST_PATH, {
                  state: { flash: `Account "${values.accountName.trim()}" created successfully.` },
                });
              }
            } catch (err: unknown) {
              setStatus(getApiMessage(err, 'Unable to save account.'));
              setSubmitting(false);
            }
          };

          const leaveForm = () => {
            if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) return;
            navigate(LIST_PATH);
          };

          return (
            <Form className="cg-entry-form" noValidate>
              <div className="entry-titlebar">
                <h2 className="cg-entry-title">
                  <span className="cg-entry-title-line" aria-hidden="true" />
                  <WalletCards size={18} aria-hidden="true" />
                  <span>{title}</span>
                  <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
                </h2>
                <EntryUniqueCode
                  entity={mode === 'create' ? 'account' : undefined}
                  label="Account Code"
                  value={detail?.accountCode}
                  recordId={accountId}
                />
              </div>

              {status ? <div className="cg-entry-alert">{status}</div> : null}

              <section>
                <h3 className="cg-entry-section-head">
                  <WalletCards size={15} aria-hidden="true" />
                  Account Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Account Name" required>
                      <Field
                        id="accountName"
                        name="accountName"
                        placeholder="Enter account name"
                        maxLength={100}
                        disabled={readOnly}
                      />
                      <FieldError name="accountName" />
                    </EntryRow>
                    <EntryRow label="Account Group" required>
                      <Field as="select" id="accountGroupId" name="accountGroupId" disabled={readOnly}>
                        <option value="">Select account group</option>
                        {groups.map((group) => (
                          <option key={group.groupId} value={String(group.groupId)}>
                            {group.groupName}
                          </option>
                        ))}
                      </Field>
                      <FieldError name="accountGroupId" />
                    </EntryRow>
                    <EntryRow label="Tax Type">
                      <Field as="select" id="taxType" name="taxType" disabled={readOnly}>
                        {TAX_TYPES.map((item) => (
                          <option key={item} value={item}>
                            {item}
                          </option>
                        ))}
                      </Field>
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Permissions" asDiv wide>
                      <span className="account-entry-radios">
                        {(
                          [
                            ['All', 'Accessible To All Branches'],
                            ['Limited', 'Limited Access'],
                          ] as const
                        ).map(([value, label]) => (
                          <label key={value}>
                            <input
                              type="radio"
                              name="accessMode"
                              checked={values.accessMode === value}
                              disabled={readOnly}
                              onChange={() => void setFieldValue('accessMode', value)}
                            />
                            {label}
                          </label>
                        ))}
                      </span>
                      <FieldError name="accessMode" />
                    </EntryRow>
                  </div>
                </div>

                {values.accessMode === 'Limited' ? (
                  <div className="account-branch-wrap">
                    <table className="account-branch-table">
                      <thead>
                        <tr>
                          <th className="is-center">S.No</th>
                          <th className="is-center">Select</th>
                          <th>Branch</th>
                          <th className="is-end">Opening Balance</th>
                          <th className="is-center">Dr / Cr</th>
                        </tr>
                      </thead>
                      <tbody>
                        {values.branchRows.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="account-branch-empty">
                              No branches available.
                            </td>
                          </tr>
                        ) : (
                          values.branchRows.map((row, index) => (
                            <tr key={row.branchId}>
                              <td className="is-center">{index + 1}</td>
                              <td className="is-center">
                                <input
                                  type="checkbox"
                                  checked={row.selected}
                                  disabled={readOnly}
                                  aria-label={`Select ${row.branchName}`}
                                  onChange={(event) =>
                                    void setFieldValue(
                                      `branchRows[${index}].selected`,
                                      event.target.checked
                                    )
                                  }
                                />
                              </td>
                              <td>
                                <div className="account-branch-name">{row.branchName}</div>
                                {row.branchCode ? (
                                  <div className="account-branch-code">{row.branchCode}</div>
                                ) : null}
                              </td>
                              <td>
                                <Field
                                  name={`branchRows[${index}].openingBalance`}
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  disabled={readOnly || !row.selected}
                                />
                              </td>
                              <td>
                                <Field
                                  as="select"
                                  name={`branchRows[${index}].balanceType`}
                                  disabled={readOnly || !row.selected}
                                >
                                  <option value="Dr">Dr</option>
                                  <option value="Cr">Cr</option>
                                </Field>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                    <FieldError name="branchRows" />
                  </div>
                ) : null}
              </section>

              <section>
                <h3 className="cg-entry-section-head">
                  <MapPin size={15} aria-hidden="true" />
                  Account Address Details
                </h3>
                <div className="cg-entry-grid">
                  <div className="cg-entry-col">
                    <EntryRow label="Person Name">
                      <Field name="personName" placeholder="Person name" disabled={readOnly} />
                      <FieldError name="personName" />
                    </EntryRow>
                    <EntryRow label="Address 1">
                      <Field name="address1" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="Address 2">
                      <Field name="address2" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="Address 3">
                      <Field name="address3" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="Pin/Zip Code">
                      <Field
                        name="pincode"
                        placeholder="6-digit pin code"
                        inputMode="numeric"
                        maxLength={6}
                        disabled={readOnly}
                      />
                      <FieldError name="pincode" />
                    </EntryRow>
                    <EntryRow label="Email ID">
                      <Field
                        name="email"
                        type="email"
                        placeholder="name@example.com"
                        disabled={readOnly}
                      />
                      <FieldError name="email" />
                    </EntryRow>
                    <EntryRow label="TIN No">
                      <Field name="tinNo" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="Service Tax No">
                      <Field name="serviceTaxNo" disabled={readOnly} />
                    </EntryRow>
                  </div>
                  <div className="cg-entry-col">
                    <EntryRow label="Phone">
                      <Field
                        name="phone"
                        placeholder="10-digit number"
                        inputMode="numeric"
                        maxLength={12}
                        disabled={readOnly}
                      />
                      <FieldError name="phone" />
                    </EntryRow>
                    <EntryRow label="CST No">
                      <Field name="cstNo" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="MFL No">
                      <Field name="mflNo" disabled={readOnly} />
                    </EntryRow>
                    <EntryRow label="PAN No">
                      <Field name="panNo">
                        {({ field }: FieldProps) => (
                          <input
                            {...field}
                            id="panNo"
                            maxLength={10}
                            placeholder="ABCDE1234F"
                            disabled={readOnly}
                            onChange={(event) =>
                              void setFieldValue(
                                'panNo',
                                event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                              )
                            }
                          />
                        )}
                      </Field>
                      <FieldError name="panNo" />
                    </EntryRow>
                    <EntryRow label="Bill To Bill Adjustment" asDiv wide>
                      <span className="account-entry-radios">
                        {YES_NO.map((option) => (
                          <label key={option}>
                            <input
                              type="radio"
                              name="billToBillAdjustment"
                              checked={values.billToBillAdjustment === option}
                              disabled={readOnly}
                              onChange={() => void setFieldValue('billToBillAdjustment', option)}
                            />
                            {option}
                          </label>
                        ))}
                      </span>
                    </EntryRow>
                    <EntryRow label="Cost Cen. Analysis" asDiv wide>
                      <span className="account-entry-radios">
                        {YES_NO.map((option) => (
                          <label key={option}>
                            <input
                              type="radio"
                              name="costCenterAnalysis"
                              checked={values.costCenterAnalysis === option}
                              disabled={readOnly}
                              onChange={() => void setFieldValue('costCenterAnalysis', option)}
                            />
                            {option}
                          </label>
                        ))}
                      </span>
                    </EntryRow>
                  </div>
                </div>
              </section>

              <div className="cg-entry-actions">
                <div className="cg-entry-buttons">
                  {!readOnly && canSave ? (
                    <button
                      type="button"
                      className="cg-entry-save"
                      disabled={isSubmitting}
                      onClick={() => {
                        void saveAccount();
                      }}
                    >
                      <Save size={14} />
                      {isSubmitting ? 'Saving' : 'Save'}
                    </button>
                  ) : null}
                  <button type="button" className="cg-entry-cancel" onClick={leaveForm}>
                    <X size={14} />
                    {readOnly ? 'Close' : 'Cancel'}
                  </button>
                  <button type="button" className="cg-entry-list" onClick={leaveForm}>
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
