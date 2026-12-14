/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the bank form page for the banks.
 */
import { Field, Form, Formik, useFormikContext } from 'formik';
import {
  Building2,
  Calculator,
  CreditCard,
  FileText,
  Landmark,
  Pencil,
  Search,
  Wallet,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterFormState,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { notifyError, notifySuccess } from '../../components/ui';
import { accountApi, type AccountListRecord } from '../../services/accountService';
import { getApiMessage } from '../../services/apiEnvelope';
import {
  ACCOUNT_TYPES,
  ACCOUNT_USAGES,
  APPROVAL_LEVELS,
  BANK_TYPES,
  COMMON_BANKS,
  COMPANIES,
  bankApi,
  emptyBankForm,
  type BankFormValues,
} from '../../services/bankService';
import { branchApi, type BranchManager, type BranchRecord } from '../../services/branchService';
import { usePlaceFormRecord } from '../places/usePlaceFormRecord';
import { bankSchema, bankToForm, buildBankPayload } from './bankForm';

const LIST_PATH = '/masters/banks';
const COL = 'col-12 col-md-6 col-lg-4';
const COL_QUARTER = 'col-12 col-sm-6 col-lg-3';

/*
 * This function is used to define the FieldProps type.
*/
type FieldProps = {
  name: keyof BankFormValues;
  label: string;
  required?: boolean;
  placeholder?: string;
  type?: string;
  className?: string;
  disabled?: boolean;
};

/*
 * This function is used to define the CheckChip type.
*/
function CheckChip({
  name,
  label,
  value,
  disabled,
}: {
  name: string;
  label: string;
  value?: string;
  disabled?: boolean;
}) {
  return (
    <label className="mc-choice">
      <Field type="checkbox" name={name} value={value} disabled={disabled} />
      {label}
    </label>
  );
}

/*
 * This function is used to define the IfscLookupButton type.
*/
function IfscLookupButton({ disabled }: { disabled?: boolean }) {
  const { values, setFieldValue } = useFormikContext<BankFormValues>();
  const [busy, setBusy] = useState(false);

  const lookup = async () => {
    const code = values.ifscCode.trim().toUpperCase();
    if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(code)) {
      notifyError('Invalid IFSC', 'Enter a valid 11-character IFSC code first.');
      return;
    }
    setBusy(true);
    try {
      const result = await bankApi.lookupIfsc(code);
      const fill = (field: keyof BankFormValues, value: string) => {
        if (value) void setFieldValue(field, value);
      };
      void setFieldValue('ifscCode', code);
      if (!values.bankName.trim()) fill('bankName', result.bankName);
      fill('bankBranchName', result.branchName);
      fill('branchAddress', result.address);
      fill('city', result.city);
      fill('district', result.district);
      fill('state', result.state);
      fill('micrCode', result.micrCode);
      notifySuccess('Branch details filled from IFSC.');
    } catch (err: unknown) {
      notifyError('IFSC lookup failed', getApiMessage(err, 'Unable to look up IFSC code.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className="btn btn-outline-primary"
      disabled={disabled || busy}
      onClick={() => void lookup()}
      title="Fill branch details from IFSC"
    >
      <Search size={14} className="me-1" />
      {busy ? 'Fetching…' : 'Fetch'}
    </button>
  );
}

/*
 * This function is used to define the BankFormPage type.
*/
export default function BankFormPage() {
  const navigate = useNavigate();
  const { recordId, isEdit, readOnly, record, loading, error } = usePlaceFormRecord(
    bankApi.get,
    'bank'
  );
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [accounts, setAccounts] = useState<AccountListRecord[]>([]);
  const [users, setUsers] = useState<BranchManager[]>([]);

  useEffect(() => {
    void Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 100 }),
      accountApi.list({ page: 1, pageSize: 200, status: 'Active' }),
      branchApi.managers(),
    ]).then(([branchResult, accountResult, userResult]) => {
      if (branchResult.status === 'fulfilled') setBranches(branchResult.value.data);
      if (accountResult.status === 'fulfilled') setAccounts(accountResult.value.data);
      if (userResult.status === 'fulfilled') setUsers(userResult.value.data);
    });
  }, []);

  const title = readOnly ? 'View Bank' : isEdit ? 'Edit Bank' : 'Add Bank';
  const initialValues = useMemo(
    () => (record ? bankToForm(record) : emptyBankForm()),
    [record]
  );
  const schema = useMemo(() => bankSchema(isEdit), [isEdit]);

  const input = ({
    name,
    label,
    required,
    placeholder,
    type = 'text',
    className = COL,
    disabled,
  }: FieldProps) => (
    <div className={className}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field
        id={name}
        name={name}
        type={type}
        className="form-control"
        placeholder={placeholder}
        disabled={readOnly || disabled}
      />
      <MasterFieldError name={name} />
    </div>
  );

  const select = (
    name: keyof BankFormValues,
    label: string,
    options: ReactNode,
    { required, disabled, className = COL }: { required?: boolean; disabled?: boolean; className?: string } = {}
  ) => (
    <div className={className}>
      <ReqLabel required={required} htmlFor={name}>
        {label}
      </ReqLabel>
      <Field
        as="select"
        id={name}
        name={name}
        className="form-select"
        disabled={readOnly || disabled}
      >
        {options}
      </Field>
      <MasterFieldError name={name} />
    </div>
  );

  const textarea = (name: keyof BankFormValues, label: string, className = 'col-12') => (
    <div className={className}>
      <ReqLabel htmlFor={name}>{label}</ReqLabel>
      <Field
        as="textarea"
        id={name}
        name={name}
        rows={2}
        className="form-control"
        disabled={readOnly}
      />
    </div>
  );

  const listOptions = (items: readonly string[]) =>
    items.map((item) => (
      <option key={item} value={item}>
        {item}
      </option>
    ));

  return (
    <MasterFormShell
      icon={<Landmark size={18} />}
      title={title}
      subtitle="Company bank accounts, ledger mapping and payment channels."
      listPath={LIST_PATH}
      listLabel="Banks"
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
              const payload = buildBankPayload(values);
              if (isEdit && recordId) await bankApi.update(recordId, payload);
              else await bankApi.create(payload);
              navigate(LIST_PATH, {
                state: { flash: `Bank ${isEdit ? 'updated' : 'created'} successfully.` },
              });
            } catch (err: unknown) {
              helpers.setStatus(getApiMessage(err, 'Unable to save bank.'));
            } finally {
              helpers.setSubmitting(false);
            }
          }}
        >
          {({ values, setFieldValue, isSubmitting, status }) => (
            <Form noValidate>
              <MasterSection icon={<Landmark size={15} />} title="Bank Details">
                <div className="row g-2 g-md-3">
                  {input({
                    name: 'bankCode',
                    label: 'Bank Code',
                    placeholder: 'Auto-generated if blank',
                    disabled: isEdit,
                  })}
                  <div className={COL}>
                    <ReqLabel required htmlFor="bankName">
                      Bank Name
                    </ReqLabel>
                    <Field
                      id="bankName"
                      name="bankName"
                      list="common-banks"
                      className="form-control"
                      placeholder="e.g. State Bank of India"
                      disabled={readOnly}
                    />
                    <datalist id="common-banks">
                      {COMMON_BANKS.map((item) => (
                        <option key={item} value={item} />
                      ))}
                    </datalist>
                    <MasterFieldError name="bankName" />
                  </div>
                  {input({ name: 'bankShortName', label: 'Short Name', placeholder: 'e.g. SBI' })}
                  {select('bankType', 'Bank Type', listOptions(BANK_TYPES), { required: true })}
                  {textarea('description', 'Description', 'col-12 col-lg-8')}
                </div>
              </MasterSection>

              <MasterSection
                icon={<CreditCard size={15} />}
                title="Account Details"
                hint={
                  isEdit
                    ? `Leave the account number blank to keep the current one (${record?.accountNumberMasked ?? 'not set'}).`
                    : undefined
                }
              >
                <div className="row g-2 g-md-3">
                  {input({ name: 'accountHolderName', label: 'Account Holder Name', required: true })}
                  {input({
                    name: 'accountNumber',
                    label: 'Account Number',
                    required: !isEdit,
                    type: 'password',
                    placeholder: isEdit ? 'Unchanged' : 'Account number',
                  })}
                  {input({
                    name: 'confirmAccountNumber',
                    label: 'Confirm Account Number',
                    type: 'password',
                    placeholder: 'Re-enter account number',
                  })}
                  {select('accountType', 'Account Type', listOptions(ACCOUNT_TYPES), {
                    required: true,
                  })}
                  <div className={COL}>
                    <ReqLabel required htmlFor="ifscCode">
                      IFSC Code
                    </ReqLabel>
                    <div className="input-group">
                      <Field
                        id="ifscCode"
                        name="ifscCode"
                        className="form-control text-uppercase"
                        placeholder="e.g. SBIN0001234"
                        maxLength={11}
                        disabled={readOnly}
                      />
                      {!readOnly ? <IfscLookupButton /> : null}
                    </div>
                    <MasterFieldError name="ifscCode" />
                  </div>
                  {input({ name: 'micrCode', label: 'MICR Code' })}
                  {input({ name: 'bankBranchName', label: 'Bank Branch Name', required: true })}
                  {textarea('branchAddress', 'Branch Address', 'col-12 col-lg-8')}
                  {input({ name: 'city', label: 'City', className: COL_QUARTER })}
                  {input({ name: 'district', label: 'District', className: COL_QUARTER })}
                  {input({ name: 'state', label: 'State', className: COL_QUARTER })}
                  {input({
                    name: 'pincode',
                    label: 'Pincode',
                    className: COL_QUARTER,
                    placeholder: '6 digits',
                  })}
                </div>
              </MasterSection>

              <MasterSection icon={<Building2 size={15} />} title="Company & Branch Mapping">
                <div className="row g-2 g-md-3">
                  {select('companyName', 'Company', listOptions(COMPANIES))}
                  {select(
                    'defaultBranchId',
                    'Default Branch',
                    <>
                      <option value="">None</option>
                      {branches.map((item) => (
                        <option key={item.branchID} value={item.branchID}>
                          {item.branchName}
                        </option>
                      ))}
                    </>
                  )}
                  {select(
                    'responsiblePersonId',
                    'Responsible Person',
                    <>
                      <option value="">Select person</option>
                      {users.map((item) => (
                        <option key={item.userID} value={item.userID}>
                          {item.fullName}
                        </option>
                      ))}
                    </>
                  )}
                  <div className="col-12">
                    <ReqLabel>Branch Applicability</ReqLabel>
                    <div className="mc-choice-group">
                      {['All Branches', 'Selected Branches'].map((option) => (
                        <label key={option} className="mc-choice">
                          <input
                            type="radio"
                            name="branchScope"
                            checked={values.branchScope === option}
                            disabled={readOnly}
                            onChange={() => {
                              void setFieldValue('branchScope', option);
                              if (option === 'All Branches') void setFieldValue('branchIds', []);
                            }}
                          />
                          {option}
                        </label>
                      ))}
                    </div>
                  </div>
                  {values.branchScope === 'Selected Branches' ? (
                    <div className="col-12">
                      <ReqLabel required>Branches</ReqLabel>
                      <div className="mc-choice-group">
                        {branches.length ? (
                          branches.map((item) => (
                            <CheckChip
                              key={item.branchID}
                              name="branchIds"
                              value={String(item.branchID)}
                              label={item.branchName}
                              disabled={readOnly}
                            />
                          ))
                        ) : (
                          <span className="text-muted small">No branches available.</span>
                        )}
                      </div>
                      <MasterFieldError name="branchIds" />
                    </div>
                  ) : null}
                  <div className="col-12">
                    <ReqLabel>Account Usage</ReqLabel>
                    <div className="mc-choice-group">
                      {ACCOUNT_USAGES.map((item) => (
                        <CheckChip
                          key={item}
                          name="accountUsages"
                          value={item}
                          label={item}
                          disabled={readOnly}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<Calculator size={15} />} title="Accounting">
                <div className="row g-2 g-md-3">
                  {select(
                    'linkedLedgerAccountId',
                    'Linked Ledger Account',
                    <>
                      <option value="">None</option>
                      {accounts.map((item) => (
                        <option key={item.accountId} value={item.accountId}>
                          {item.accountCode} — {item.accountName}
                        </option>
                      ))}
                    </>
                  )}
                  {input({ name: 'openingBalance', label: 'Opening Balance', type: 'number' })}
                  {select(
                    'openingBalanceType',
                    'Balance Type',
                    listOptions(['Debit', 'Credit'])
                  )}
                  {input({ name: 'openingBalanceDate', label: 'Opening Balance Date', type: 'date' })}
                  <div className="col-12">
                    <ReqLabel>Posting Options</ReqLabel>
                    <div className="mc-choice-group">
                      <CheckChip name="reconciliationRequired" label="Reconciliation Required" disabled={readOnly} />
                      <CheckChip name="allowDirectPosting" label="Direct Posting" disabled={readOnly} />
                      <CheckChip name="allowBankTransfers" label="Bank Transfers" disabled={readOnly} />
                      <CheckChip name="allowChequeTransactions" label="Cheque Transactions" disabled={readOnly} />
                      <CheckChip name="allowOnlineTransactions" label="Online Transactions" disabled={readOnly} />
                    </div>
                  </div>
                </div>
              </MasterSection>

              <MasterSection icon={<Wallet size={15} />} title="Payment Settings">
                <div className="row g-2 g-md-3">
                  <div className="col-12">
                    <ReqLabel>Payment Channels</ReqLabel>
                    <div className="mc-choice-group">
                      <CheckChip name="upiEnabled" label="UPI" disabled={readOnly} />
                      <CheckChip name="netBankingEnabled" label="Net Banking" disabled={readOnly} />
                      <CheckChip name="neftEnabled" label="NEFT" disabled={readOnly} />
                      <CheckChip name="rtgsEnabled" label="RTGS" disabled={readOnly} />
                      <CheckChip name="impsEnabled" label="IMPS" disabled={readOnly} />
                      <CheckChip name="chequeEnabled" label="Cheque" disabled={readOnly} />
                    </div>
                  </div>
                  {input({
                    name: 'upiId',
                    label: 'UPI ID',
                    placeholder: 'name@bank',
                    disabled: !values.upiEnabled,
                  })}
                  {input({ name: 'minimumTransferAmount', label: 'Minimum Transfer', type: 'number' })}
                  {input({ name: 'maximumTransferAmount', label: 'Maximum Transfer', type: 'number' })}
                  <div className={COL}>
                    <ReqLabel>Approval</ReqLabel>
                    <div className="mc-choice-group">
                      <CheckChip name="approvalRequired" label="Approval Required" disabled={readOnly} />
                    </div>
                  </div>
                  {select(
                    'approvalLevel',
                    'Approval Level',
                    <>
                      <option value="">Select level</option>
                      {listOptions(APPROVAL_LEVELS)}
                    </>,
                    { required: values.approvalRequired, disabled: !values.approvalRequired }
                  )}
                </div>
              </MasterSection>

              <MasterSection icon={<FileText size={15} />} title="Additional Details">
                <div className="row g-2 g-md-3">
                  {input({ name: 'customerId', label: 'Customer ID' })}
                  {input({ name: 'bankContactNumber', label: 'Bank Contact Number', type: 'tel' })}
                  {input({ name: 'bankEmail', label: 'Bank Email', type: 'email' })}
                  {input({ name: 'relationshipManager', label: 'Relationship Manager' })}
                  {input({ name: 'accountOpeningDate', label: 'Account Opening Date', type: 'date' })}
                  {input({ name: 'accountClosingDate', label: 'Account Closing Date', type: 'date' })}
                  {input({
                    name: 'supportingDocuments',
                    label: 'Supporting Documents',
                    placeholder: 'Document references or links',
                    className: 'col-12 col-lg-6',
                  })}
                  {textarea('remarks', 'Remarks', 'col-12 col-lg-6')}
                </div>
              </MasterSection>

              <MasterFormActions
                readOnly={readOnly}
                submitting={isSubmitting}
                status={status}
                saveLabel={isEdit ? 'Update Bank' : 'Save Bank'}
                onCancel={() => navigate(LIST_PATH)}
                extra={
                  readOnly && recordId ? (
                    <button
                      type="button"
                      className="sc-btn sc-btn--ghost"
                      onClick={() => navigate(`${LIST_PATH}/${recordId}/edit`)}
                    >
                      <Pencil size={15} />
                      Edit
                    </button>
                  ) : null
                }
              />
            </Form>
          )}
        </Formik>
      ) : null}
    </MasterFormShell>
  );
}
