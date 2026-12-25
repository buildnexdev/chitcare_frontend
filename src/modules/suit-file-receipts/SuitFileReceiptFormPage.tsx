/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the suit file receipt form page for the suit file receipts.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { IndianRupee, Landmark, ReceiptText } from 'lucide-react';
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
import { useChitReceiptModal } from '../../components/receipts/ChitReceiptModal';
import { loadReceiptCompany, slipFromSuitFileForm } from '../../components/receipts/chitReceiptModel';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import { useTxnSaveMode } from '../../components/transactions/txnSaveMode';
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
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import {
  SuitFileEntrySide,
  SuitFileEntryState,
  SuitFileEntryTitle,
} from '../suiteFileMasters/suitFileEntry';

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
 * This function is used to define the SuitFileReceiptFormPage type.
*/
export default function SuitFileReceiptFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const receiptId = id ? Number(id) : null;
  const isEdit = receiptId !== null && !Number.isNaN(receiptId);
  const saveMode = useTxnSaveMode();
  const [printFlash, setPrintFlash] = useState<string | null>(null);
  const receiptModal = useChitReceiptModal(() => {
    if (!printFlash) return;
    const flash = printFlash;
    setPrintFlash(null);
    navigate(LIST_PATH, { state: { flash } });
  });
  const previewSeq = useRef(0);

  const openReceiptSlip = (values: Values) => {
    void receiptModal.showAsync(async () => {
      const company = await loadReceiptCompany();
      return slipFromSuitFileForm(withTotals(values), company, values.chitGroupCode);
    });
  };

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
    const mode = saveMode.take();
    const payload = buildSuitFileReceiptPayload(withTotals(values));
    try {
      if (isEdit && receiptId) {
        await suitFileReceiptApi.update(receiptId, payload);
        if (mode === 'print') {
          setPrintFlash('Suit filed receipt updated successfully.');
          openReceiptSlip(values);
          return;
        }
        navigate(LIST_PATH, { state: { flash: 'Suit filed receipt updated successfully.' } });
        return;
      }
      await suitFileReceiptApi.create(payload);
      if (mode === 'print') {
        setPrintFlash('Suit filed receipt saved successfully.');
        openReceiptSlip(values);
        return;
      }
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

  const title = isEdit ? 'Edit Suit Filed Receipt' : 'Update Suit File Receipts';

  if (loadingRecord || loadError) {
    return (
      <SuitFileEntryState
        loading={loadingRecord}
        error={loadError}
        label="Loading suit filed receipt…"
      />
    );
  }

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <Formik initialValues={initialValues} enableReinitialize validationSchema={schema} onSubmit={handleSubmit}>
        {({ values, setValues, setFieldValue, handleBlur, isSubmitting, status, submitForm }) => {
          const showCheque = isChequeMode(values.mode);
          const isRtgs = values.mode === 'RTGS/NEFT';
          const groupsForBranch = values.branchId
            ? groups.filter((group) => group.branchId === Number(values.branchId))
            : groups;
          const netDue = num(values.netDue);
          const balanceAfter = Math.max(0, netDue - num(values.onAccount));

          const moneyChange = (name: MoneyKey) => (event: ChangeEvent<HTMLInputElement>) => {
            const value = sanitizeMoney(event.target.value);
            void setValues((cur) => withTotals({ ...cur, [name]: value }));
          };

          return (
            <Form className="cg-entry-form" noValidate>
              <SuitFileEntryTitle
                icon={<ReceiptText size={18} aria-hidden="true" />}
                title={title}
                entity="suitReceipt"
                codeLabel="Receipt Code"
                recordId={receiptId}
              />

              {status ? <div className="cg-entry-alert">{status}</div> : null}
              {previewError ? <div className="cg-entry-alert">{previewError}</div> : null}

              <div className="rc-entry-layout rc-entry-layout--classic">
                <div className="rc-entry-main">
                  <section>
                    <h3 className="cg-entry-section-head">
                      <ReceiptText size={15} aria-hidden="true" />
                      Suit File Receipts
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Collection At" required>
                        <Field as="select" name="collectionBranchId">
                          <option value="">Select branch</option>
                          {branches.map((branch) => (
                            <option key={branch.branchID} value={String(branch.branchID)}>
                              {branch.branchName}
                            </option>
                          ))}
                        </Field>
                        <EntryError name="collectionBranchId" />
                      </EntryRow>
                      <EntryRow label="Date Of Receipt" required>
                        <DateField name="receiptDate" />
                        <EntryError name="receiptDate" />
                      </EntryRow>
                      <EntryRow label="Branch" required>
                        <Field
                          as="select"
                          name="branchId"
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
                        <EntryError name="branchId" />
                      </EntryRow>
                      <EntryRow label="Group&Tkt No." required>
                        <span className="rc-group-ticket sf-group-ticket">
                          <Field
                            as="select"
                            name="groupId"
                            disabled={!values.branchId}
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
                          <Field
                            name="ticketNumber"
                            maxLength={30}
                            disabled={!values.groupId}
                            onChange={(event: ChangeEvent<HTMLInputElement>) => {
                              const ticketNumber = event.target.value.replace(/\s/g, '');
                              void setValues((cur) =>
                                ticketNumber === cur.ticketNumber
                                  ? cur
                                  : { ...cur, ticketNumber, groupMemberId: '' }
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
                        </span>
                        <EntryError name="groupId" />
                        <EntryError name="ticketNumber" />
                      </EntryRow>
                      <EntryRow label="Mode" required>
                        <Field
                          as="select"
                          name="mode"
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
                        <EntryError name="mode" />
                      </EntryRow>
                      <EntryRow label="Receipt No">
                        <span className="rc-series-pair">
                          <Field
                            name="receiptSeries"
                            maxLength={10}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptSeries', event.target.value.toUpperCase())
                            }
                          />
                          <Field
                            name="receiptNo"
                            inputMode="numeric"
                            maxLength={10}
                            placeholder="Digits only"
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue('receiptNo', event.target.value.replace(/\D/g, ''))
                            }
                          />
                        </span>
                        <EntryError name="receiptSeries" />
                        <EntryError name="receiptNo" />
                      </EntryRow>
                      <EntryRow label="TR. No.">
                        <Field name="trNo" maxLength={20} />
                        <EntryError name="trNo" />
                      </EntryRow>
                      <EntryRow label="TR Date" required={Boolean(values.trNo?.trim())}>
                        <DateField name="trDate" />
                        <EntryError name="trDate" />
                      </EntryRow>
                      <EntryRow label="Subscriber">
                        <Field
                          name="subscriberName"
                          maxLength={150}
                          placeholder={loadingPreview ? 'Loading…' : 'Auto-filled from ticket'}
                        />
                        <EntryError name="subscriberName" />
                      </EntryRow>
                      <EntryRow label="Debit To">
                        <Field name="debitTo" maxLength={200} />
                        <EntryError name="debitTo" />
                      </EntryRow>
                      <EntryRow label="Adjusted From">
                        <Field name="adjustedFrom" maxLength={120} placeholder="Branch-Group-Ticket" />
                        <EntryError name="adjustedFrom" />
                      </EntryRow>
                    </div>

                    <h3 className="cg-entry-section-head">
                      <IndianRupee size={15} aria-hidden="true" />
                      Receipt Amount, Installments & Charges
                    </h3>
                    <div className="cg-entry-col rc-refund-form">
                      <EntryRow label="Receipt Amount" required>
                        <Field
                          name="receiptAmount"
                          inputMode="decimal"
                          placeholder="0.00"
                          className="is-amount"
                          onChange={moneyChange('receiptAmount')}
                        />
                        <EntryError name="receiptAmount" />
                      </EntryRow>
                      <EntryRow label="On Account">
                        <input readOnly className="is-amount" value={money(num(values.onAccount))} />
                      </EntryRow>
                      <EntryRow label="Total Charges">
                        <input readOnly className="is-amount" value={money(num(values.totalCharges))} />
                      </EntryRow>
                      <EntryRow label="Charge 1">
                        <span className="rc-cheque-pair">
                          <Field
                            as="select"
                            name="charge1Type"
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const type = event.target.value;
                              void setValues((cur) =>
                                withTotals({ ...cur, charge1Type: type, ...(type ? {} : { charge1Amount: '0' }) })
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
                          <Field
                            name="charge1Amount"
                            inputMode="decimal"
                            className="is-amount"
                            onChange={moneyChange('charge1Amount')}
                          />
                        </span>
                        <EntryError name="charge1Type" />
                        <EntryError name="charge1Amount" />
                      </EntryRow>
                      <EntryRow label="Charge 2">
                        <span className="rc-cheque-pair">
                          <Field
                            as="select"
                            name="charge2Type"
                            onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                              const type = event.target.value;
                              void setValues((cur) =>
                                withTotals({ ...cur, charge2Type: type, ...(type ? {} : { charge2Amount: '0' }) })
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
                          <Field
                            name="charge2Amount"
                            inputMode="decimal"
                            className="is-amount"
                            onChange={moneyChange('charge2Amount')}
                          />
                        </span>
                        <EntryError name="charge2Type" />
                        <EntryError name="charge2Amount" />
                      </EntryRow>
                      <EntryRow label="Reasons">
                        <Field
                          as="textarea"
                          name="reasons"
                          rows={2}
                          maxLength={500}
                          placeholder="Reason / remarks (optional)"
                        />
                        <EntryError name="reasons" />
                      </EntryRow>
                    </div>

                    {showCheque ? (
                      <>
                        <h3 className="cg-entry-section-head">
                          <Landmark size={15} aria-hidden="true" />
                          {isRtgs ? 'RTGS / NEFT Details' : 'Cheque / DD Details'}
                        </h3>
                        <div className="cg-entry-col rc-refund-form">
                          <EntryRow label={isRtgs ? 'UTR / Ref No' : 'Number'} required>
                            <Field
                              name="chequeNumber"
                              maxLength={isRtgs ? 22 : 6}
                              inputMode={isRtgs ? 'text' : 'numeric'}
                              onChange={(event: ChangeEvent<HTMLInputElement>) =>
                                void setFieldValue(
                                  'chequeNumber',
                                  isRtgs
                                    ? event.target.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase()
                                    : event.target.value.replace(/\D/g, '')
                                )
                              }
                            />
                            <EntryError name="chequeNumber" />
                          </EntryRow>
                          <EntryRow label={isRtgs ? 'Transfer Date' : 'Date'} required>
                            <DateField name="chequeDate" />
                            <EntryError name="chequeDate" />
                          </EntryRow>
                          <EntryRow label="Bank" required>
                            <Field name="chequeBank" maxLength={120} />
                            <EntryError name="chequeBank" />
                          </EntryRow>
                          <EntryRow label="Place">
                            <Field name="chequePlace" maxLength={120} />
                            <EntryError name="chequePlace" />
                          </EntryRow>
                          {!isRtgs ? (
                            <EntryRow label="Type">
                              <span className="sf-choice-row">
                                <label>
                                  <Field type="checkbox" name="nonLocal" />
                                  <span>Non Local</span>
                                </label>
                                <label>
                                  <Field type="checkbox" name="sameCheque" />
                                  <span>Same Cheque</span>
                                </label>
                              </span>
                            </EntryRow>
                          ) : null}
                        </div>
                      </>
                    ) : null}
                  </section>
                </div>

                <SuitFileEntrySide
                  sections={[
                    {
                      title: 'Subscriber Information',
                      lines: [
                        ['Payable', money(num(values.payable))],
                        ['Paid', money(num(values.paid))],
                        ['Paidupto', values.paidUpto],
                        ['L.P.Date', formatDate(values.lpDate)],
                        ['Name', loadingPreview ? 'Loading…' : values.subscriberName],
                        ['Address', values.memberAddress],
                        ['Less AtCr', money(num(values.lateAtCr))],
                        ['NetDue', money(netDue)],
                        ['Penalty', money(num(values.penalty))],
                        ['D.F.D', money(num(values.dfd))],
                        ['Suit File', suit.suitFileId ? `SF #${suit.suitFileId}` : '—'],
                        ['Settlement', suit.settlementAmount ? money(suit.settlementAmount) : '—'],
                        ['Balance', money(balanceAfter)],
                      ],
                    },
                  ]}
                />
              </div>

              <TxnEntryActions
                isSubmitting={isSubmitting}
                saveLabel={isEdit ? 'Update' : 'Save'}
                listPath={LIST_PATH}
                onPrint={() => openReceiptSlip(values)}
                isEdit={isEdit}
                saveMode={saveMode}
                submitForm={submitForm}
              />
            </Form>
          );
        }}
      </Formik>
      {receiptModal.modal}
    </div>
  );
}
