/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file receipt form page for the suit file receipts.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import {
  Building2,
  IndianRupee,
  Landmark,
  NotebookPen,
  Printer,
  ReceiptText,
  RotateCcw,
  Scale,
  UserRound,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
} from 'react';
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
import { notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import { chitGroupApi, type ChitGroupListRecord } from '../../services/chitGroupService';
import {
  buildSuitFileReceiptPayload,
  emptySuitFileReceiptForm,
  recordToSuitFileReceiptForm,
  SUIT_FILE_RECEIPT_MODES,
  suitFileReceiptApi,
  type SuitFileReceiptFormValues,
} from '../../services/suitFileReceiptService';
import {
  isChequeMode,
  money,
  moneyField,
  num,
  receiptBaseRules,
  sanitizeMoney,
  todayIso,
} from '../member-receipts/receiptFormUtils';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';

const LIST_PATH = '/transactions/suite-file/suite-filed-receipt-entry-list';

const CHARGE_TYPES = ['OTHERS', 'LEGAL', 'PENALTY', 'COURT FEE', 'ADVOCATE'];

/*
 * This function is used to define the Values type.
*/
type Values = SuitFileReceiptFormValues;

/*
 * This function is used to define the MoneyKey type.
*/
type MoneyKey = 'receiptAmount' | 'charge1Amount' | 'charge2Amount';

/*
 * This function is used to define the SaveMode type.
*/
type SaveMode = 'list' | 'new' | 'print';

/*
 * This function is used to define the SuitInfo type.
*/
type SuitInfo = { suitFileId: number | null; settlementAmount: number | null };

const EMPTY_SUIT: SuitInfo = { suitFileId: null, settlementAmount: null };

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/** Charges = charge 1 + charge 2 + penalty; on account = receipt − charges (never negative). */
const withTotals = (values: Values): Values => {
  const total = num(values.charge1Amount) + num(values.charge2Amount) + num(values.penalty);
  return {
    ...values,
    totalCharges: String(total),
    onAccount: String(Math.max(0, num(values.receiptAmount) - total)),
  };
};

/*
 * This function is used to define the shiftIso type.
*/
const shiftIso = (iso: string, months: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1 + months, d);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};

/*
 * This function is used to define the chargeAmount type.
*/
const chargeAmount = (typeKey: 'charge1Type' | 'charge2Type', label: string) =>
  moneyField(label).test('type', `Select the ${label.toLowerCase()} type`, function (value) {
    return num(value) <= 0 || Boolean((this.parent[typeKey] as string | undefined)?.trim());
  });

/*
 * This function is used to define the escapeHtml type.
*/
const escapeHtml = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

/*
 * This function is used to define the printStub type.
*/
const printStub = (values: Values) => {
  const rows: Array<[string, string]> = [
    ['Receipt No', [values.receiptSeries, values.receiptNo].filter(Boolean).join(' / ') || '—'],
    ['Date', formatDate(values.receiptDate)],
    ['Subscriber', values.subscriberName || '—'],
    ['Group / Ticket', `${values.chitGroupCode || '—'} / ${values.ticketNumber || '—'}`],
    ['Mode', values.mode],
    ['Amount', `₹${money(num(values.receiptAmount))}`],
    ['On Account', `₹${money(num(values.onAccount))}`],
    ['Total Charges', `₹${money(num(values.totalCharges))}`],
  ];
  const html = `<!doctype html><html><head><title>Suit Filed Receipt</title>
    <style>body{font-family:Segoe UI,Arial,sans-serif;padding:24px}h1{font-size:18px}table{border-collapse:collapse;width:100%}td{padding:6px 8px;border-bottom:1px solid #ddd}</style>
    </head><body><h1>Suit Filed Receipt</h1><table>
    ${rows.map(([k, v]) => `<tr><td>${escapeHtml(k)}</td><td>${escapeHtml(v)}</td></tr>`).join('')}
    </table><script>window.onload=()=>window.print()</script></body></html>`;
  const win = window.open('', '_blank', 'width=720,height=640');
  if (!win) return;
  win.document.write(html);
  win.document.close();
};

/*
 * This function is used to define the SuitFileReceiptFormPage type.
*/
export default function SuitFileReceiptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);
  const saveMode = useRef<SaveMode>('list');
  const previewSeq = useRef(0);

  const [initialValues, setInitialValues] = useState<Values>(emptySuitFileReceiptForm);
  const [loadingRecord, setLoadingRecord] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [groups, setGroups] = useState<ChitGroupListRecord[]>([]);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [suit, setSuit] = useState<SuitInfo>(EMPTY_SUIT);

  const schema = useMemo(() => {
    const base = receiptBaseRules(SUIT_FILE_RECEIPT_MODES);
    return Yup.object({
      collectionBranchId: Yup.string().required('Collection At is required'),
      branchId: base.branchId,
      mode: base.mode,
      receiptDate: base.receiptDate,
      groupId: base.groupId,
      ticketNumber: Yup.string()
        .trim()
        .required('Ticket number is required')
        .max(30, 'Max 30 characters')
        .matches(/^[A-Za-z0-9/-]*$/, 'Only letters, digits, / and -')
        .test('resolved', 'No subscriber found for this ticket — check group and ticket', function () {
          return Boolean(this.parent.groupMemberId);
        }),
      subscriberName: Yup.string().trim().max(150, 'Max 150 characters'),
      receiptSeries: base.receiptSeries,
      receiptNo: base.receiptNo,
      trNo: base.trNo,
      trDate: base.trDate,
      debitTo: Yup.string().trim().max(200, 'Max 200 characters'),
      adjustedFrom: Yup.string().trim().max(120, 'Max 120 characters'),
      receiptAmount: base.receiptAmount.test(
        'charges',
        'Total charges cannot exceed the receipt amount',
        function (value) {
          return num(this.parent.totalCharges) <= num(value);
        }
      ),
      charge1Type: Yup.string().trim().max(80),
      charge2Type: Yup.string().trim().max(80),
      charge1Amount: chargeAmount('charge1Type', 'Charge 1'),
      charge2Amount: chargeAmount('charge2Type', 'Charge 2'),
      reasons: Yup.string().trim().max(500, 'Max 500 characters'),
      chequeNumber: base.chequeNumber,
      chequeDate: Yup.string().when('mode', ([mode], field) => {
        if (!isChequeMode(mode)) return field;
        const required = field.required('Instrument date is required');
        if (mode === 'DD/Cheque') {
          return required.test('stale', 'Cheque / DD older than 3 months is not valid', function (value) {
            const ref = (this.parent.receiptDate as string | undefined) || todayIso();
            return !value || value >= shiftIso(ref, -3);
          });
        }
        return required.test('future', 'Transfer date cannot be after the receipt date', function (value) {
          const ref = (this.parent.receiptDate as string | undefined) || todayIso();
          return !value || value <= ref;
        });
      }),
      chequeBank: Yup.string()
        .trim()
        .when('mode', ([mode], field) =>
          isChequeMode(mode)
            ? field.required('Bank name is required').min(2, 'Enter a valid bank name').max(120, 'Max 120 characters')
            : field
        ),
      chequePlace: Yup.string().trim().max(120, 'Max 120 characters'),
    });
  }, []);

  const loadLookups = useCallback(async () => {
    const [branchResult, groupResult] = await Promise.allSettled([
      branchApi.list({ page: 1, pageSize: 200 }),
      chitGroupApi.list({ page: 1, pageSize: 500 }),
    ]);
    const branchRows = branchResult.status === 'fulfilled' ? branchResult.value.data : [];
    setBranches(branchRows);
    setGroups(groupResult.status === 'fulfilled' ? groupResult.value.data : []);
    if (!isEdit && branchRows.length === 1) {
      const only = String(branchRows[0].branchID);
      setInitialValues((current) => ({
        ...current,
        branchId: current.branchId || only,
        collectionBranchId: current.collectionBranchId || only,
      }));
    }
  }, [isEdit]);

  useEffect(() => {
    void loadLookups();
  }, [loadLookups]);

  useEffect(() => {
    if (!isEdit || receiptId === null) {
      setLoadingRecord(false);
      return;
    }
    let cancelled = false;
    setLoadingRecord(true);
    setLoadError(null);
    void (async () => {
      try {
        const record = await suitFileReceiptApi.get(receiptId);
        if (cancelled) return;
        const form = recordToSuitFileReceiptForm(record);
        setInitialValues(form);
        if (form.branchId && form.groupId && form.ticketNumber) {
          // Side-panel context only; saved amounts are kept as recorded.
          try {
            const preview = await suitFileReceiptApi.preview(
              Number(form.branchId),
              Number(form.groupId),
              form.ticketNumber
            );
            if (!cancelled) {
              setSuit({ suitFileId: preview.suitFileId, settlementAmount: preview.settlementAmount });
              setInitialValues((current) => ({ ...current, memberAddress: preview.memberAddress ?? '' }));
            }
          } catch {
            /* preview is informational on edit */
          }
        }
      } catch (err: unknown) {
        if (!cancelled) setLoadError(getApiMessage(err, 'Unable to load receipt.'));
      } finally {
        if (!cancelled) setLoadingRecord(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, receiptId]);

  const loadPreview = async (
    branchId: string,
    groupId: string,
    ticketNumber: string,
    setValues: FormikHelpers<Values>['setValues']
  ) => {
    setPreviewError(null);
    const ticket = ticketNumber.trim();
    if (!branchId || !groupId || !ticket) return;
    const seq = ++previewSeq.current;
    setLoadingPreview(true);
    try {
      const preview = await suitFileReceiptApi.preview(Number(branchId), Number(groupId), ticket);
      if (seq !== previewSeq.current) return;
      setSuit({ suitFileId: preview.suitFileId, settlementAmount: preview.settlementAmount });
      const netDue = Number(preview.netDue || 0);
      const penalty = Number(preview.penalty || 0);
      void setValues((cur) => ({
        ...cur,
        groupMemberId: String(preview.groupMemberId),
        subscriberName: preview.subscriberName || '',
        memberAddress: preview.memberAddress ?? '',
        chitGroupCode: preview.chitGroupCode ?? cur.chitGroupCode,
        payable: String(preview.payable ?? 0),
        paid: String(preview.paid ?? 0),
        paidUpto: preview.paidUpto ?? '',
        lateAtCr: String(preview.lateAtCr ?? 0),
        netDue: String(netDue),
        penalty: String(penalty),
        receiptAmount: String(netDue),
        onAccount: String(Math.max(0, netDue - penalty)),
        totalCharges: String(penalty),
        ...(isEdit ? {} : { debitTo: 'CASH ON HAND' }),
      }));
    } catch (err: unknown) {
      if (seq !== previewSeq.current) return;
      setSuit(EMPTY_SUIT);
      void setValues((cur) => ({ ...cur, groupMemberId: '' }));
      setPreviewError(getApiMessage(err, 'Person / settlement details not found.'));
    } finally {
      if (seq === previewSeq.current) setLoadingPreview(false);
    }
  };

  const handleSubmit = async (values: Values, helpers: FormikHelpers<Values>) => {
    helpers.setStatus(null);
    const mode = saveMode.current;
    saveMode.current = 'list';
    const payload = buildSuitFileReceiptPayload(withTotals(values));
    try {
      if (isEdit && receiptId) {
        await suitFileReceiptApi.update(receiptId, payload);
        if (mode === 'print') printStub(values);
        navigate(LIST_PATH, { state: { flash: 'Suit filed receipt updated successfully.' } });
        return;
      }
      await suitFileReceiptApi.create(payload);
      if (mode === 'print') printStub(values);
      if (mode === 'new') {
        notifySuccess('Suit filed receipt saved successfully.');
        const next = emptySuitFileReceiptForm();
        helpers.resetForm({
          values: {
            ...next,
            branchId: values.branchId,
            collectionBranchId: values.collectionBranchId,
            receiptDate: values.receiptDate,
            receiptSeries: values.receiptSeries || next.receiptSeries,
          },
        });
        setSuit(EMPTY_SUIT);
        setPreviewError(null);
        return;
      }
      navigate(LIST_PATH, { state: { flash: 'Suit filed receipt saved successfully.' } });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to save receipt.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <MasterFormShell
      icon={<ReceiptText size={18} />}
      title={isEdit ? 'Edit Suit Filed Receipt' : 'New Suit Filed Receipt'}
      subtitle="Transactions → Suite File → Suit Filed Receipts"
      listPath={LIST_PATH}
    >
      {loadingRecord || loadError ? (
        <MasterFormState loading={loadingRecord} error={loadError} />
      ) : (
        <Formik initialValues={initialValues} enableReinitialize validationSchema={schema} onSubmit={handleSubmit}>
          {({ values, errors, touched, setValues, setFieldValue, handleBlur, isSubmitting, status, submitForm }) => {
            const showCheque = isChequeMode(values.mode);
            const isRtgs = values.mode === 'RTGS/NEFT';
            const groupsForBranch = values.branchId
              ? groups.filter((group) => group.branchId === Number(values.branchId))
              : groups;
            const netDue = num(values.netDue);
            const balanceAfter = Math.max(0, netDue - num(values.onAccount));
            const invalid = (name: keyof Values) => (touched[name] && errors[name] ? ' is-invalid' : '');

            const moneyChange = (name: MoneyKey) => (event: ChangeEvent<HTMLInputElement>) => {
              const value = sanitizeMoney(event.target.value);
              void setValues((cur) => withTotals({ ...cur, [name]: value }));
            };

            const moneyInput = (name: MoneyKey, label: string, required = false, col = 'col-6 col-md-4') => (
              <div className={col}>
                <ReqLabel required={required} htmlFor={name}>
                  {label}
                </ReqLabel>
                <Field
                  id={name}
                  name={name}
                  inputMode="decimal"
                  placeholder="0.00"
                  className={`form-control text-end${invalid(name)}`}
                  onChange={moneyChange(name)}
                />
                <MasterFieldError name={name} />
              </div>
            );

            const chargeRow = (typeKey: 'charge1Type' | 'charge2Type', amountKey: MoneyKey, label: string) => (
              <>
                <div className="col-6 col-md-4">
                  <ReqLabel htmlFor={typeKey}>{label}</ReqLabel>
                  <Field
                    as="select"
                    id={typeKey}
                    name={typeKey}
                    className={`form-select${invalid(typeKey)}`}
                    onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                      const type = event.target.value;
                      void setValues((cur) =>
                        withTotals({ ...cur, [typeKey]: type, ...(type ? {} : { [amountKey]: '0' }) })
                      );
                    }}
                  >
                    <option value="">None</option>
                    {CHARGE_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </Field>
                  <MasterFieldError name={typeKey} />
                </div>
                {moneyInput(amountKey, 'Amount (₹)', false, 'col-6 col-md-2')}
              </>
            );

            return (
              <Form noValidate>
                {previewError ? (
                  <div className="sc-section pb-0">
                    <div className="alert alert-warning py-2 mb-0">{previewError}</div>
                  </div>
                ) : null}

                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<Building2 size={15} />} title="Receipt Details">
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="collectionBranchId">
                            Collection At
                          </ReqLabel>
                          <Field
                            as="select"
                            id="collectionBranchId"
                            name="collectionBranchId"
                            className={`form-select${invalid('collectionBranchId')}`}
                          >
                            <option value="">Select branch</option>
                            {branches.map((branch) => (
                              <option key={branch.branchID} value={String(branch.branchID)}>
                                {branch.branchName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="collectionBranchId" />
                        </div>
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="branchId">
                            Branch
                          </ReqLabel>
                          <Field
                            as="select"
                            id="branchId"
                            name="branchId"
                            className={`form-select${invalid('branchId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const branchId = event.target.value;
                              previewSeq.current += 1;
                              setLoadingPreview(false);
                              setSuit(EMPTY_SUIT);
                              setPreviewError(null);
                              void setValues((cur) => ({
                                ...cur,
                                branchId,
                                collectionBranchId: cur.collectionBranchId || branchId,
                                groupId: '',
                                chitGroupCode: '',
                                groupMemberId: '',
                              }));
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
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="mode">
                            Mode
                          </ReqLabel>
                          <Field
                            as="select"
                            id="mode"
                            name="mode"
                            className={`form-select${invalid('mode')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const mode = event.target.value;
                              void setValues((cur) => ({
                                ...cur,
                                mode,
                                ...(isChequeMode(mode)
                                  ? {}
                                  : {
                                      chequeNumber: '',
                                      chequeDate: '',
                                      chequeBank: '',
                                      chequePlace: '',
                                      nonLocal: false,
                                      sameCheque: false,
                                    }),
                              }));
                            }}
                          >
                            {SUIT_FILE_RECEIPT_MODES.map((mode) => (
                              <option key={mode} value={mode}>
                                {mode}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="mode" />
                        </div>
                        <div className="col-12 col-md-6 col-lg-3">
                          <ReqLabel required htmlFor="receiptDate">
                            Date Of Receipt
                          </ReqLabel>
                          <Field
                            id="receiptDate"
                            name="receiptDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('receiptDate')}`}
                          />
                          <MasterFieldError name="receiptDate" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="receiptSeries">Receipt Series</ReqLabel>
                          <Field
                            id="receiptSeries"
                            name="receiptSeries"
                            maxLength={10}
                            className={`form-control${invalid('receiptSeries')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptSeries', event.target.value.toUpperCase())
                            }
                          />
                          <MasterFieldError name="receiptSeries" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="receiptNo">Receipt No</ReqLabel>
                          <Field
                            id="receiptNo"
                            name="receiptNo"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="Digits only"
                            className={`form-control${invalid('receiptNo')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptNo', event.target.value.replace(/\D/g, ''))
                            }
                          />
                          <MasterFieldError name="receiptNo" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel htmlFor="trNo">TR No</ReqLabel>
                          <Field id="trNo" name="trNo" maxLength={20} className={`form-control${invalid('trNo')}`} />
                          <MasterFieldError name="trNo" />
                        </div>
                        <div className="col-6 col-md-3">
                          <ReqLabel required={Boolean(values.trNo?.trim())} htmlFor="trDate">
                            TR Date
                          </ReqLabel>
                          <Field
                            id="trDate"
                            name="trDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('trDate')}`}
                          />
                          <MasterFieldError name="trDate" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<UserRound size={15} />}
                      title="Subscriber"
                      hint="Pick the group and enter the ticket number — subscriber and dues load automatically."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-6">
                          <ReqLabel required htmlFor="groupId">
                            Group
                          </ReqLabel>
                          <Field
                            as="select"
                            id="groupId"
                            name="groupId"
                            disabled={!values.branchId}
                            className={`form-select${invalid('groupId')}`}
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const groupId = event.target.value;
                              const group = groups.find((row) => String(row.groupId) === groupId);
                              setSuit(EMPTY_SUIT);
                              void setValues((cur) => ({
                                ...cur,
                                groupId,
                                chitGroupCode: group?.groupCode ?? '',
                                groupMemberId: '',
                              }));
                              if (groupId && values.ticketNumber.trim()) {
                                void loadPreview(values.branchId, groupId, values.ticketNumber, setValues);
                              }
                            }}
                          >
                            <option value="">{values.branchId ? 'Select group' : 'Select branch first'}</option>
                            {groupsForBranch.map((group) => (
                              <option key={group.groupId} value={String(group.groupId)}>
                                {group.groupCode} — {group.groupName}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="groupId" />
                        </div>
                        <div className="col-6 col-md-2">
                          <ReqLabel required htmlFor="ticketNumber">
                            Tkt No
                          </ReqLabel>
                          <Field
                            id="ticketNumber"
                            name="ticketNumber"
                            maxLength={30}
                            disabled={!values.groupId}
                            className={`form-control${invalid('ticketNumber')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              const ticketNumber = event.target.value.replace(/\s/g, '');
                              void setValues((cur) =>
                                ticketNumber === cur.ticketNumber ? cur : { ...cur, ticketNumber, groupMemberId: '' }
                              );
                            }}
                            onBlur={(event: FocusEvent<HTMLInputElement>) => {
                              handleBlur(event);
                              if (!values.groupMemberId) {
                                void loadPreview(values.branchId, values.groupId, event.target.value, setValues);
                              }
                            }}
                            onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                              if (event.key === 'Enter') {
                                event.preventDefault();
                                event.currentTarget.blur();
                              }
                            }}
                          />
                          <MasterFieldError name="ticketNumber" />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel htmlFor="subscriberName">Subscriber</ReqLabel>
                          <Field
                            id="subscriberName"
                            name="subscriberName"
                            maxLength={150}
                            placeholder={loadingPreview ? 'Loading…' : 'Auto-filled from ticket'}
                            className={`form-control${invalid('subscriberName')}`}
                          />
                          <MasterFieldError name="subscriberName" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="debitTo">Debit To</ReqLabel>
                          <Field
                            id="debitTo"
                            name="debitTo"
                            maxLength={200}
                            className={`form-control${invalid('debitTo')}`}
                          />
                          <MasterFieldError name="debitTo" />
                        </div>
                        <div className="col-12 col-md-6">
                          <ReqLabel htmlFor="adjustedFrom">Adjusted From</ReqLabel>
                          <Field
                            id="adjustedFrom"
                            name="adjustedFrom"
                            maxLength={120}
                            placeholder="Branch-Group-Ticket"
                            className={`form-control${invalid('adjustedFrom')}`}
                          />
                          <MasterFieldError name="adjustedFrom" />
                        </div>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<IndianRupee size={15} />}
                      title="Amount & Charges"
                      hint="On Account = Receipt Amount − Total Charges (Charge 1 + Charge 2 + Penalty)."
                    >
                      <div className="row g-2 g-md-3">
                        {moneyInput('receiptAmount', 'Receipt Amount (₹)', true)}
                        <div className="col-6 col-md-4">
                          <ReqLabel htmlFor="onAccount">On Account (₹)</ReqLabel>
                          <input
                            id="onAccount"
                            className="form-control text-end"
                            value={money(num(values.onAccount))}
                            readOnly
                          />
                        </div>
                        <div className="col-6 col-md-4">
                          <ReqLabel htmlFor="totalCharges">Total Charges (₹)</ReqLabel>
                          <input
                            id="totalCharges"
                            className="form-control text-end"
                            value={money(num(values.totalCharges))}
                            readOnly
                          />
                        </div>
                        {chargeRow('charge1Type', 'charge1Amount', 'Charge 1')}
                        {chargeRow('charge2Type', 'charge2Amount', 'Charge 2')}
                      </div>
                    </MasterSection>

                    {showCheque ? (
                      <MasterSection
                        icon={<Landmark size={15} />}
                        title={isRtgs ? 'RTGS / NEFT Details' : 'Cheque / DD Details'}
                      >
                        <div className="row g-2 g-md-3">
                          <div className="col-12 col-md-6 col-lg-3">
                            <ReqLabel required htmlFor="chequeNumber">
                              {isRtgs ? 'UTR / Reference No' : 'Cheque / DD No'}
                            </ReqLabel>
                            <Field
                              id="chequeNumber"
                              name="chequeNumber"
                              maxLength={isRtgs ? 22 : 6}
                              inputMode={isRtgs ? 'text' : 'numeric'}
                              className={`form-control${invalid('chequeNumber')}`}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue(
                                  'chequeNumber',
                                  isRtgs
                                    ? event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
                                    : event.target.value.replace(/\D/g, '')
                                )
                              }
                            />
                            <MasterFieldError name="chequeNumber" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-3">
                            <ReqLabel required htmlFor="chequeDate">
                              {isRtgs ? 'Transfer Date' : 'Cheque / DD Date'}
                            </ReqLabel>
                            <Field
                              id="chequeDate"
                              name="chequeDate"
                              type="date"
                              min={isRtgs ? undefined : shiftIso(values.receiptDate || todayIso(), -3)}
                              max={isRtgs ? values.receiptDate || todayIso() : undefined}
                              className={`form-control${invalid('chequeDate')}`}
                            />
                            <MasterFieldError name="chequeDate" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-3">
                            <ReqLabel required htmlFor="chequeBank">
                              Bank
                            </ReqLabel>
                            <Field
                              id="chequeBank"
                              name="chequeBank"
                              maxLength={120}
                              className={`form-control${invalid('chequeBank')}`}
                            />
                            <MasterFieldError name="chequeBank" />
                          </div>
                          <div className="col-12 col-md-6 col-lg-3">
                            <ReqLabel htmlFor="chequePlace">Place</ReqLabel>
                            <Field
                              id="chequePlace"
                              name="chequePlace"
                              maxLength={120}
                              className={`form-control${invalid('chequePlace')}`}
                            />
                            <MasterFieldError name="chequePlace" />
                          </div>
                          {!isRtgs ? (
                            <div className="col-12">
                              <div className="mc-choice-group">
                                <label className="mc-choice">
                                  <Field type="checkbox" name="nonLocal" />
                                  <span>Non Local</span>
                                </label>
                                <label className="mc-choice">
                                  <Field type="checkbox" name="sameCheque" />
                                  <span>Same Cheque</span>
                                </label>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </MasterSection>
                    ) : null}

                    <MasterSection icon={<NotebookPen size={15} />} title="Reasons">
                      <Field
                        id="reasons"
                        name="reasons"
                        as="textarea"
                        rows={2}
                        maxLength={500}
                        placeholder="Reason / remarks (optional)"
                        className={`form-control${invalid('reasons')}`}
                      />
                      <MasterFieldError name="reasons" />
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
                            {loadingPreview ? 'Loading…' : values.subscriberName || 'No subscriber selected'}
                          </div>
                          <div className="rc-side-sub">
                            {values.groupMemberId || values.ticketNumber
                              ? `${values.chitGroupCode || 'Group'} · Ticket ${values.ticketNumber || '—'}`
                              : 'Pick a group and ticket to see suit dues'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-red">
                          <span>Payable / Claim</span>
                          <strong>₹{money(num(values.payable))}</strong>
                        </div>
                        <div className="rc-side-stat is-green">
                          <span>Received</span>
                          <strong>₹{money(num(values.paid))}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Net Due</span>
                          <strong>₹{money(netDue)}</strong>
                        </div>
                        <div className="rc-side-stat is-blue">
                          <span>Late At Cr</span>
                          <strong>₹{money(num(values.lateAtCr))}</strong>
                        </div>
                      </div>
                      <div className={`rc-side-stat rc-side-stat--wide ${balanceAfter > 0 ? 'is-amber' : 'is-green'}`}>
                        <span>Balance after this receipt</span>
                        <strong>₹{money(balanceAfter)}</strong>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Suit file</dt>
                        <dd>{suit.suitFileId ? `SF #${suit.suitFileId}` : '—'}</dd>
                        <dt>Settlement</dt>
                        <dd>{suit.settlementAmount ? `₹${money(suit.settlementAmount)}` : '—'}</dd>
                        <dt>Paid up to</dt>
                        <dd>{values.paidUpto || '—'}</dd>
                        <dt>L.P. Date</dt>
                        <dd>{formatDate(values.lpDate)}</dd>
                        <dt>Penalty</dt>
                        <dd>₹{money(num(values.penalty))}</dd>
                        <dt>D.F.D</dt>
                        <dd>₹{money(num(values.dfd))}</dd>
                        <dt>Address</dt>
                        <dd>{values.memberAddress || '—'}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting}
                  status={status}
                  saveLabel={isEdit ? 'Update Receipt' : 'Save Receipt'}
                  onCancel={() => navigate(LIST_PATH)}
                  extra={
                    <>
                      {!isEdit ? (
                        <button
                          type="button"
                          className="sc-btn sc-btn--ghost me-auto"
                          disabled={isSubmitting}
                          onClick={() => {
                            saveMode.current = 'new';
                            void submitForm().finally(() => {
                              saveMode.current = 'list';
                            });
                          }}
                        >
                          <RotateCcw size={15} />
                          Save &amp; New
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className={`sc-btn sc-btn--ghost${isEdit ? ' me-auto' : ''}`}
                        disabled={isSubmitting}
                        onClick={() => {
                          saveMode.current = 'print';
                          void submitForm().finally(() => {
                            saveMode.current = 'list';
                          });
                        }}
                      >
                        <Printer size={15} />
                        {isEdit ? 'Update & Print' : 'Save & Print'}
                      </button>
                    </>
                  }
                />
              </Form>
            );
          }}
        </Formik>
      )}
    </MasterFormShell>
  );
}
