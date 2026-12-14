/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the account form page for the accounts.
 */
import { Formik, Form, Field } from 'formik';
import { Building2, FileText, MapPin, WalletCards } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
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
 * This function is used to define the AccountFormPage type.
*/
export default function AccountFormPage({ mode, accountId }: AccountFormPageProps) {
  const navigate = useNavigate();
  const readOnly = mode === 'view';
  const isEdit = mode === 'edit' || mode === 'view';

  const [groups, setGroups] = useState<AccountGroupRecord[]>([]);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [detail, setDetail] = useState<AccountDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const title =
    mode === 'view' ? 'View Account' : mode === 'edit' ? 'Edit Account' : 'Account Creation';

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

  const waiting = loading || (isEdit && !detail && !loadError);

  const textField = (name: keyof AccountEntryValues, label: string, props: Record<string, unknown> = {}) => (
    <>
      <ReqLabel htmlFor={name}>{label}</ReqLabel>
      <Field id={name} name={name} className="form-control" disabled={readOnly} {...props} />
      <MasterFieldError name={name} />
    </>
  );

  return (
    <MasterFormShell
      icon={<WalletCards size={18} />}
      title={title}
      subtitle="Account name under an account group with branch access and contact details."
      listPath={LIST_PATH}
    >
      {waiting || loadError ? (
        <MasterFormState loading={waiting} error={loadError} />
      ) : (
        <Formik
          enableReinitialize
          initialValues={initialValues}
          validationSchema={schema}
          onSubmit={async (values, helpers) => {
            if (readOnly) return;
            helpers.setStatus(null);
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
              helpers.setStatus(getApiMessage(err, 'Unable to save account.'));
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status, dirty, errors, touched }) => (
            <Form noValidate>
              <MasterSection icon={<WalletCards size={14} />} title="Account Details">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="accountName">
                      Account Name
                    </ReqLabel>
                    <Field
                      id="accountName"
                      name="accountName"
                      className="form-control"
                      placeholder="Enter account name"
                      maxLength={100}
                      disabled={readOnly}
                    />
                    <MasterFieldError name="accountName" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel required htmlFor="accountGroupId">
                      Account Group
                    </ReqLabel>
                    <Field
                      as="select"
                      id="accountGroupId"
                      name="accountGroupId"
                      className="form-select"
                      disabled={readOnly}
                    >
                      <option value="">Select account group</option>
                      {groups.map((group) => (
                        <option key={group.groupId} value={group.groupId}>
                          {group.groupName}
                        </option>
                      ))}
                    </Field>
                    <MasterFieldError name="accountGroupId" />
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    <ReqLabel htmlFor="taxType">Tax Type</ReqLabel>
                    <Field
                      as="select"
                      id="taxType"
                      name="taxType"
                      className="form-select"
                      disabled={readOnly}
                    >
                      {TAX_TYPES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Field>
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<Building2 size={14} />} title="Branch Access">
                <div className="mc-choice-group mb-2">
                  {(
                    [
                      ['All', 'Accessible To All Branches'],
                      ['Limited', 'Limited Access'],
                    ] as const
                  ).map(([value, label]) => (
                    <label key={value} className="mc-choice">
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
                </div>

                {values.accessMode === 'Limited' ? (
                  <div className="sc-table-wrap">
                    <table className="sc-table">
                      <thead>
                        <tr>
                          <th className="is-center" style={{ width: 52 }}>
                            Select
                          </th>
                          <th>Branch</th>
                          <th style={{ width: 200 }}>Opening Balance</th>
                          <th style={{ width: 120 }}>Dr / Cr</th>
                        </tr>
                      </thead>
                      <tbody>
                        {values.branchRows.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="sc-table-empty">
                              No branches available.
                            </td>
                          </tr>
                        ) : (
                          values.branchRows.map((row, index) => (
                            <tr key={row.branchId}>
                              <td className="is-center">
                                <input
                                  type="checkbox"
                                  className="form-check-input"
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
                                <div className="fw-semibold">{row.branchName}</div>
                                <div className="text-muted small">{row.branchCode}</div>
                              </td>
                              <td>
                                <Field
                                  name={`branchRows[${index}].openingBalance`}
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  className="form-control form-control-sm text-end"
                                  disabled={readOnly || !row.selected}
                                />
                              </td>
                              <td>
                                <Field
                                  as="select"
                                  name={`branchRows[${index}].balanceType`}
                                  className="form-select form-select-sm"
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
                    {touched.branchRows && typeof errors.branchRows === 'string' ? (
                      <div className="gr-field-error">{errors.branchRows}</div>
                    ) : null}
                  </div>
                ) : null}
              </MasterSection>

              <MasterSection icon={<MapPin size={14} />} title="Address & Contact">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-4">
                    {textField('personName', 'Contact Person', { placeholder: 'Person name' })}
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    {textField('phone', 'Phone', {
                      placeholder: '10-digit number',
                      inputMode: 'numeric',
                      maxLength: 12,
                    })}
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    {textField('email', 'Email ID', { type: 'email', placeholder: 'name@example.com' })}
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    {textField('address1', 'Address Line 1')}
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    {textField('address2', 'Address Line 2')}
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    {textField('address3', 'Address Line 3')}
                  </div>
                  <div className="col-12 col-md-6 col-lg-4">
                    {textField('pincode', 'Pin Code', {
                      placeholder: '6-digit pin code',
                      inputMode: 'numeric',
                      maxLength: 6,
                    })}
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<FileText size={14} />} title="Tax & Analysis">
                <div className="row g-2 g-md-3">
                  <div className="col-12 col-md-6 col-lg-3">
                    {textField('panNo', 'PAN No', {
                      placeholder: 'ABCDE1234F',
                      maxLength: 10,
                      onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                        void setFieldValue(
                          'panNo',
                          event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                        ),
                    })}
                  </div>
                  <div className="col-12 col-md-6 col-lg-3">{textField('tinNo', 'TIN No')}</div>
                  <div className="col-12 col-md-6 col-lg-3">{textField('cstNo', 'CST No')}</div>
                  <div className="col-12 col-md-6 col-lg-3">{textField('mflNo', 'MFL No')}</div>
                  <div className="col-12 col-md-6 col-lg-3">
                    {textField('serviceTaxNo', 'Service Tax No')}
                  </div>
                  <div className="col-12 col-md-6 col-lg-3">
                    <ReqLabel>Bill To Bill Adjustment</ReqLabel>
                    <div className="mc-choice-group">
                      {YES_NO.map((option) => (
                        <label key={option} className="mc-choice">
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
                    </div>
                  </div>
                  <div className="col-12 col-md-6 col-lg-3">
                    <ReqLabel>Cost Centre Analysis</ReqLabel>
                    <div className="mc-choice-group">
                      {YES_NO.map((option) => (
                        <label key={option} className="mc-choice">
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
                    </div>
                  </div>
                </div>
              </MasterSection>

              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status as string | null}
                onCancel={() => {
                  if (!readOnly && dirty && !window.confirm('Discard unsaved changes?')) return;
                  navigate(LIST_PATH);
                }}
              />
            </Form>
          )}
        </Formik>
      )}
    </MasterFormShell>
  );
}
