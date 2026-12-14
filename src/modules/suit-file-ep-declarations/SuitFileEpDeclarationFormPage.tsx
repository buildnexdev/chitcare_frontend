/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file ep declaration form page for the suit file ep declarations.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Calculator, FileSignature, FileText, Receipt, Scale } from 'lucide-react';
import { useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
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
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  buildSuitFileEpDeclarationPayload,
  computeEpDeclarationAmounts,
  emptySuitFileEpDeclarationForm,
  EP_AWARD_FEE_KEYS,
  recordToSuitFileEpDeclarationForm,
  suitFileEpDeclarationApi,
  type SuitFileEpDeclarationFormValues,
} from '../../services/suitFileEpDeclarationService';
import '../../styles/member-receipt.css';
import { suitFileOptionLabel, useBranchSuitFiles } from '../suit-file-decrees/useBranchSuitFiles';
import { moneyField, money, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/suite-file/ep-declaration-entry-list';

const AWARD_LABELS: Record<(typeof EP_AWARD_FEE_KEYS)[number], string> = {
  courtFee: 'Court Fee',
  advocateFee: 'Advocate Fee',
  typingCharges: 'Typing Charges',
  stampsMisc: 'Stamps / Misc',
};

/*
 * This function is used to define the MoneyKey type.
*/
type MoneyKey =
  | 'decreeAmt'
  | 'decreeCost'
  | 'interestAmt'
  | 'lessPayment'
  | 'lessInterest'
  | (typeof EP_AWARD_FEE_KEYS)[number];

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  suitFileNo: Yup.string().trim().required('Suit file is required').max(50, 'Max 50 characters'),
  epNo: Yup.string()
    .trim()
    .max(20, 'Max 20 characters')
    .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -'),
  epDate: Yup.string()
    .required('EP date is required')
    .test('not-future', 'EP date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-decree', 'EP date cannot be before the decree date', function (value) {
      const decreed = String(this.parent.decreeDate ?? '').slice(0, 10);
      return !value || !decreed || value >= decreed;
    })
    .test('after-sf', 'EP date cannot be before the suit filing date', function (value) {
      const filed = String(this.parent.sfDate ?? '').slice(0, 10);
      return !value || !filed || value >= filed;
    }),
  decreeAmt: moneyField('Decree amount')
    .required('Decree amount is required')
    .test('gt0', 'Decree amount must be greater than 0', (value) => num(value) > 0),
  decreeCost: moneyField('Decree cost'),
  interestAmt: moneyField('Interest amount'),
  lessPayment: moneyField('Less payment').test(
    'lte-total',
    'Less payment and less interest cannot exceed the total amount',
    function (value) {
      const p = this.parent;
      const total = num(p.decreeAmt) + num(p.decreeCost) + num(p.interestAmt);
      return num(value) + num(p.lessInterest) <= total;
    }
  ),
  lessInterest: moneyField('Less interest'),
  ...Object.fromEntries(EP_AWARD_FEE_KEYS.map((key) => [key, moneyField(AWARD_LABELS[key])])),
});

const createSchema = editSchema.shape({
  suitFileId: Yup.string().required('Suit file details could not be loaded — reselect the suit file'),
});

const clearedSuitFile = {
  suitFileId: '',
  subscriberName: '',
  chitReference: '',
  memberAddress: '',
  sfDate: '',
  sfAmount: '',
  epFiledCount: '0',
  decreeDate: '',
  decreeAmt: '0',
  decreeCost: '0',
  interestAmt: '0',
  decreeAmountInfo: '',
  totalInterest: '0',
  noOfDays: '0',
};

/*
 * This function is used to define the SuitFileEpDeclarationFormPage type.
*/
export default function SuitFileEpDeclarationFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const epId = id ? Number(id) : null;
  const isEdit = epId !== null && !Number.isNaN(epId);

  const [initialValues, setInitialValues] = useState<SuitFileEpDeclarationFormValues>(() => ({
    ...emptySuitFileEpDeclarationForm(),
    epDate: todayIso(),
  }));
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const { suitFiles, loading: loadingSuitFiles } = useBranchSuitFiles(branchId);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => {
        setBranches(result.data);
        if (isEdit || result.data.length !== 1) return;
        const only = String(result.data[0].branchID);
        setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
        setBranchId((current) => current || only);
        void suitFileEpDeclarationApi
          .nextNumber(Number(only))
          .then((next) =>
            setInitialValues((current) => ({ ...current, epNo: current.epNo || next.epNo }))
          )
          .catch(() => undefined);
      })
      .catch(() => setBranches([]));
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || epId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileEpDeclarationApi.get(epId);
        if (cancelled) return;
        const form = recordToSuitFileEpDeclarationForm(record);
        setInitialValues(form);
        setBranchId(form.branchId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load EP declaration.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, epId]);

  const loadPreview = async (
    branch: string,
    suitFileNo: string,
    patch: (next: Partial<SuitFileEpDeclarationFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branch || !suitFileNo.trim()) {
      patch(clearedSuitFile);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileEpDeclarationApi.preview(Number(branch), suitFileNo.trim());
      patch({
        suitFileId: String(preview.suitFileId),
        suitFileNo: preview.suitFileNo || suitFileNo.trim(),
        subscriberName: preview.subscriberName ?? '',
        chitReference: preview.chitReference ?? '',
        memberAddress: preview.memberAddress ?? '',
        sfDate: preview.sfDate ?? '',
        sfAmount: String(preview.sfAmount ?? ''),
        epFiledCount: String(preview.epFiledCount ?? 0),
        decreeDate: preview.decreeDate ?? '',
        decreeAmt: String(preview.decreeAmt ?? 0),
        decreeCost: String(preview.decreeCost ?? 0),
        interestAmt: String(preview.interestAmt ?? 0),
        decreeAmountInfo: preview.decreeAmountInfo ?? '',
        totalInterest: String(preview.totalInterest ?? 0),
        noOfDays: String(preview.noOfDays ?? 0),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Suit file not found.'));
      patch(clearedSuitFile);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: SuitFileEpDeclarationFormValues,
    helpers: FormikHelpers<SuitFileEpDeclarationFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSuitFileEpDeclarationPayload(values);
      if (isEdit && epId) {
        await suitFileEpDeclarationApi.update(epId, payload);
        navigate(LIST_PATH, { state: { flash: 'EP declaration updated successfully.' } });
        return;
      }
      await suitFileEpDeclarationApi.create(payload);
      navigate(LIST_PATH, {
        state: {
          flash: `EP declaration${values.epNo.trim() ? ` ${values.epNo.trim()}` : ''} saved for suit file ${values.suitFileNo.trim()}.`,
        },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save EP declaration.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<FileSignature size={18} />}
      title={isEdit ? 'Edit E.P Declaration' : 'New E.P Declaration'}
      subtitle="Transactions → Suite File → E.P Declaration Entry"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik
          initialValues={initialValues}
          enableReinitialize
          validationSchema={isEdit ? editSchema : createSchema}
          onSubmit={handleSubmit}
        >
          {({ values, errors, touched, setFieldValue, setValues, isSubmitting, status }) => {
            const invalid = (name: keyof SuitFileEpDeclarationFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuitFileEpDeclarationFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const amounts = computeEpDeclarationAmounts(values);

            const moneyInput = (name: MoneyKey, label: string, required = false) => (
              <>
                <ReqLabel required={required} htmlFor={name}>
                  {label}
                </ReqLabel>
                <Field
                  id={name}
                  name={name}
                  inputMode="decimal"
                  maxLength={13}
                  className={`form-control text-end${invalid(name)}`}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    void setFieldValue(name, sanitizeMoney(event.target.value))
                  }
                />
                <MasterFieldError name={name} />
              </>
            );
            const readOnlyMoney = (key: string, label: string, value: number, bold = false) => (
              <>
                <ReqLabel htmlFor={key}>{label}</ReqLabel>
                <input
                  id={key}
                  className={`form-control text-end${bold ? ' fw-bold' : ''}`}
                  value={money(value)}
                  readOnly
                  tabIndex={-1}
                />
              </>
            );

            const currentListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);
            const noDecree = Boolean(values.suitFileId) && !values.decreeDate && !loadingPreview;

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<FileText size={15} />} title="Suit File E.P">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const branch = event.target.value;
                              patch({ branchId: branch, suitFileNo: '', epNo: '', ...clearedSuitFile });
                              setBranchId(branch);
                              setPreviewError(null);
                              if (branch) {
                                void suitFileEpDeclarationApi
                                  .nextNumber(Number(branch))
                                  .then((next) => void setFieldValue('epNo', next.epNo))
                                  .catch(() => undefined);
                              }
                            }}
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
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="suitFileNo">Suit File</ReqLabel>
                          <Field
                            as="select"
                            id="suitFileNo"
                            name="suitFileNo"
                            disabled={!values.branchId || loadingSuitFiles}
                            className={`form-select${invalid('suitFileNo') || invalid('suitFileId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const suitFileNo = event.target.value;
                              patch({ suitFileNo, ...clearedSuitFile });
                              void loadPreview(values.branchId, suitFileNo, patch);
                            }}
                          >
                            <option value="">
                              {!values.branchId
                                ? 'Select branch first'
                                : loadingSuitFiles
                                  ? 'Loading suit files…'
                                  : suitFiles.length
                                    ? 'Select suit file'
                                    : 'No suit files in this branch'}
                            </option>
                            {values.suitFileNo && !currentListed ? (
                              <option value={values.suitFileNo}>{values.suitFileNo}</option>
                            ) : null}
                            {suitFiles.map((file) => (
                              <option key={file.suitFileId} value={file.suitFileCode}>
                                {suitFileOptionLabel(file)}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="suitFileNo" />
                          {values.suitFileNo ? <MasterFieldError name="suitFileId" /> : null}
                        </div>
                        <div className="col-6 col-md-6">
                          <ReqLabel htmlFor="epNo">EP No</ReqLabel>
                          <Field
                            id="epNo"
                            name="epNo"
                            maxLength={20}
                            placeholder="Auto-numbered if blank"
                            className={`form-control${invalid('epNo')}`}
                          />
                          <MasterFieldError name="epNo" />
                        </div>
                        <div className="col-6 col-md-6">
                          <ReqLabel required htmlFor="epDate">EP Date</ReqLabel>
                          <Field
                            id="epDate"
                            name="epDate"
                            type="date"
                            max={todayIso()}
                            min={values.decreeDate || values.sfDate || undefined}
                            className={`form-control${invalid('epDate')}`}
                          />
                          <MasterFieldError name="epDate" />
                        </div>
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Calculator size={15} />}
                      title="E.P Amount"
                      hint={
                        noDecree
                          ? 'No decree details were found for this suit file — enter the decree amounts manually.'
                          : undefined
                      }
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-6 col-md-4">{moneyInput('decreeAmt', 'Decree Amount', true)}</div>
                        <div className="col-6 col-md-4">{moneyInput('decreeCost', 'Decree Cost')}</div>
                        <div className="col-6 col-md-4">{moneyInput('interestAmt', 'Interest Amount')}</div>
                        <div className="col-6 col-md-4">
                          {readOnlyMoney('totalAmtView', 'Total Amount', amounts.totalAmt, true)}
                        </div>
                        <div className="col-6 col-md-4">{moneyInput('lessPayment', 'Less Payment')}</div>
                        <div className="col-6 col-md-4">{moneyInput('lessInterest', 'Less Interest')}</div>
                        <div className="col-6 col-md-4">
                          {readOnlyMoney('balanceView', 'Balance', amounts.balance, true)}
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Receipt size={15} />}
                      title="Award of E.P Cost"
                      hint="EP cost is the total of the fees below and is added to the balance to give the claim amount."
                    >
                      <div className="row g-2 g-md-3">
                        {EP_AWARD_FEE_KEYS.map((key) => (
                          <div key={key} className="col-6 col-md-3">
                            {moneyInput(key, AWARD_LABELS[key])}
                          </div>
                        ))}
                        <div className="col-6 col-md-3">
                          {readOnlyMoney('epCostView', 'EP Cost', amounts.epCost, true)}
                        </div>
                        <div className="col-6 col-md-3">
                          {readOnlyMoney('claimView', 'Claim Amount', amounts.totalEpClaim, true)}
                        </div>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <Scale size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">
                            {loadingPreview
                              ? 'Loading suit file…'
                              : values.subscriberName || 'No suit file selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.suitFileNo
                              ? `SF ${values.suitFileNo}${values.chitReference ? ` · ${values.chitReference}` : ''}`
                              : 'Pick a branch and suit file to see its details'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Total Amount</span>
                          <strong>₹{money(amounts.totalAmt)}</strong>
                        </div>
                        <div className="rc-side-stat is-red">
                          <span>Balance</span>
                          <strong>₹{money(amounts.balance)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>EP Cost</span>
                          <strong>₹{money(amounts.epCost)}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>EPs Filed</span>
                          <strong>{num(values.epFiledCount)}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Claim Amount</span>
                        <strong>₹{money(amounts.totalEpClaim)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Suit filed on</dt>
                        <dd>{formatDate(values.sfDate)}</dd>
                        <dt>Suit amount</dt>
                        <dd>{values.sfAmount ? `₹${money(num(values.sfAmount))}` : '—'}</dd>
                        <dt>Decree date</dt>
                        <dd>{formatDate(values.decreeDate)}</dd>
                        <dt>Decree info</dt>
                        <dd>{values.decreeAmountInfo || '—'}</dd>
                        <dt>Total interest</dt>
                        <dd>₹{money(num(values.totalInterest))}</dd>
                        <dt>No. of days</dt>
                        <dd>{num(values.noOfDays)}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update EP Declaration' : 'Save EP Declaration'}
                  onCancel={() => navigate(LIST_PATH)}
                />
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
