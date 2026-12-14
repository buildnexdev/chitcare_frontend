/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file decree form page for the suit file decrees.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { FileText, Gavel, Receipt, Scale } from 'lucide-react';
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
  AWARD_FEE_FIELD_KEYS,
  buildSuitFileDecreePayload,
  computeDecreeSummary,
  emptySuitFileDecreeForm,
  recordToSuitFileDecreeForm,
  suitFileDecreeApi,
  type SuitFileDecreeFormValues,
} from '../../services/suitFileDecreeService';
import '../../styles/member-receipt.css';
import { moneyField, money, num, sanitizeMoney, todayIso } from '../member-receipts/receiptFormUtils';
import { suitFileOptionLabel, useBranchSuitFiles } from './useBranchSuitFiles';

const LIST_PATH = '/transactions/suite-file/decree-details-entry-list';

const AWARD_FEE_LABELS: Record<(typeof AWARD_FEE_FIELD_KEYS)[number], string> = {
  courtFee: 'Court Fee',
  advocateFee: 'Advocate Fee',
  processFee: 'Process Fee',
  typingCharges: 'Typing Charges',
  stampsMisc: 'Stamps & Misc',
  advertisement: 'Advertisement',
};

/*
 * This function is used to define the MoneyKey type.
*/
type MoneyKey =
  | 'principalAmount'
  | 'decreeAmount'
  | 'interestBefore'
  | 'interestAfter'
  | (typeof AWARD_FEE_FIELD_KEYS)[number];

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the positiveMoney type.
*/
const positiveMoney = (label: string) =>
  moneyField(label)
    .required(`${label} is required`)
    .test('gt0', `${label} must be greater than 0`, (value) => num(value) > 0);

const editSchema = Yup.object({
  branchId: Yup.string().required('Branch is required'),
  suitFileNo: Yup.string().trim().required('Suit file is required').max(50, 'Max 50 characters'),
  principalAmount: positiveMoney('Principal amount'),
  decreeAmount: positiveMoney('Decree amount'),
  interestBefore: moneyField('Interest before decree'),
  interestAfter: moneyField('Interest after decree'),
  decreeDate: Yup.string()
    .required('Decree date is required')
    .test('not-future', 'Decree date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    )
    .test('after-sf', 'Decree date cannot be before the suit filing date', function (value) {
      const filed = String(this.parent.sfDate ?? '').slice(0, 10);
      return !value || !filed || value >= filed;
    }),
  ...Object.fromEntries(
    AWARD_FEE_FIELD_KEYS.map((key) => [key, moneyField(AWARD_FEE_LABELS[key])])
  ),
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
};

/*
 * This function is used to define the SuitFileDecreeFormPage type.
*/
export default function SuitFileDecreeFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const decreeId = id ? Number(id) : null;
  const isEdit = decreeId !== null && !Number.isNaN(decreeId);

  const [initialValues, setInitialValues] = useState<SuitFileDecreeFormValues>(() => ({
    ...emptySuitFileDecreeForm(),
    decreeDate: todayIso(),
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
        if (!isEdit && result.data.length === 1) {
          const only = String(result.data[0].branchID);
          setInitialValues((current) => ({ ...current, branchId: current.branchId || only }));
          setBranchId((current) => current || only);
        }
      })
      .catch(() => setBranches([]));
  }, [isEdit]);

  useEffect(() => {
    if (!isEdit || decreeId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileDecreeApi.get(decreeId);
        if (cancelled) return;
        const form = recordToSuitFileDecreeForm(record);
        setInitialValues(form);
        setBranchId(form.branchId);
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load decree entry.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, decreeId]);

  const loadPreview = async (
    branch: string,
    suitFileNo: string,
    patch: (next: Partial<SuitFileDecreeFormValues>) => void
  ) => {
    setPreviewError(null);
    if (!branch || !suitFileNo.trim()) {
      patch(clearedSuitFile);
      return;
    }
    setLoadingPreview(true);
    try {
      const preview = await suitFileDecreeApi.preview(Number(branch), suitFileNo.trim());
      patch({
        suitFileId: String(preview.suitFileId),
        suitFileNo: preview.suitFileNo || suitFileNo.trim(),
        subscriberName: preview.subscriberName ?? '',
        chitReference: preview.chitReference ?? '',
        memberAddress: preview.memberAddress ?? '',
        sfDate: preview.sfDate ?? '',
        sfAmount: String(preview.sfAmount ?? ''),
      });
    } catch (err: unknown) {
      setPreviewError(getApiMessage(err, 'Suit file not found.'));
      patch(clearedSuitFile);
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleSubmit = async (
    values: SuitFileDecreeFormValues,
    helpers: FormikHelpers<SuitFileDecreeFormValues>
  ) => {
    helpers.setStatus(null);
    try {
      const payload = buildSuitFileDecreePayload(values);
      if (isEdit && decreeId) {
        await suitFileDecreeApi.update(decreeId, payload);
        navigate(LIST_PATH, { state: { flash: 'Decree details updated successfully.' } });
        return;
      }
      await suitFileDecreeApi.create(payload);
      navigate(LIST_PATH, {
        state: { flash: `Decree saved for suit file ${values.suitFileNo.trim()}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save decree details.'));
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<Gavel size={18} />}
      title={isEdit ? 'Edit Decree Details' : 'New Decree Details'}
      subtitle="Transactions → Suite File → Decree Details Entry"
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
            const invalid = (name: keyof SuitFileDecreeFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';
            const patch = (next: Partial<SuitFileDecreeFormValues>) =>
              void setValues((current) => ({ ...current, ...next }), true);
            const summary = computeDecreeSummary(values);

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

            const currentListed = suitFiles.some((file) => file.suitFileCode === values.suitFileNo);

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<FileText size={15} />} title="Suit File">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-5">
                          <ReqLabel required htmlFor="branchId">Branch</ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            disabled={isEdit}
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              patch({ branchId: event.target.value, suitFileNo: '', ...clearedSuitFile });
                              setBranchId(event.target.value);
                              setPreviewError(null);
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
                        <div className="col-12 col-md-7">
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
                        {previewError ? (
                          <div className="col-12">
                            <div className="alert alert-warning py-2 mb-0 small">{previewError}</div>
                          </div>
                        ) : null}
                      </div>
                    </MasterSection>

                    <MasterSection icon={<Scale size={15} />} title="Decree">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="decreeDate">Decree Date</ReqLabel>
                          <Field
                            id="decreeDate"
                            name="decreeDate"
                            type="date"
                            max={todayIso()}
                            min={values.sfDate || undefined}
                            className={`form-control${invalid('decreeDate')}`}
                          />
                          <MasterFieldError name="decreeDate" />
                        </div>
                        <div className="col-6 col-md-4">
                          {moneyInput('principalAmount', 'Principal Amount', true)}
                        </div>
                        <div className="col-6 col-md-4">
                          {moneyInput('decreeAmount', 'Decree Amount', true)}
                        </div>
                        <div className="col-6 col-md-4">
                          {moneyInput('interestBefore', 'Interest Before Decree')}
                        </div>
                        <div className="col-6 col-md-4">
                          {moneyInput('interestAfter', 'Interest After Decree')}
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<Receipt size={15} />}
                      title="Award of Decree Cost"
                      hint="Decree cost is the total of the fees below and is added to the claim amount."
                    >
                      <div className="row g-2 g-md-3">
                        {AWARD_FEE_FIELD_KEYS.map((key) => (
                          <div key={key} className="col-6 col-md-4">
                            {moneyInput(key, AWARD_FEE_LABELS[key])}
                          </div>
                        ))}
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="decreeCostTotal">Decree Cost</ReqLabel>
                          <input
                            id="decreeCostTotal"
                            className="form-control text-end fw-bold"
                            value={money(summary.decreeCost)}
                            readOnly
                            tabIndex={-1}
                          />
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
                          <span>Decree Amount</span>
                          <strong>₹{money(summary.decreeAmount)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Decree Cost</span>
                          <strong>₹{money(summary.decreeCost)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Interest</span>
                          <strong>₹{money(summary.interestAmount)}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Days to Decree</span>
                          <strong>{summary.noOfDays}</strong>
                        </div>
                      </div>
                      <div className="rc-side-stat is-green rc-side-stat--wide">
                        <span>Claim Amount</span>
                        <strong>₹{money(summary.claimAmount)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Suit filed on</dt>
                        <dd>{formatDate(values.sfDate)}</dd>
                        <dt>Suit amount</dt>
                        <dd>{values.sfAmount ? `₹${money(num(values.sfAmount))}` : '—'}</dd>
                        <dt>Decree date</dt>
                        <dd>{formatDate(values.decreeDate)}</dd>
                        <dt>Principal</dt>
                        <dd>₹{money(num(values.principalAmount))}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Decree' : 'Save Decree'}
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
