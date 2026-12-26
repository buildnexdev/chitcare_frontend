/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the received cheque form page for the received cheques.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Landmark, List, ReceiptText, RotateCcw, Search, ShieldCheck, X } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import TxnEntryActions from '../../components/transactions/TxnEntryActions';
import TxnWhatsAppButton from '../../components/transactions/TxnWhatsAppButton';
import { useTxnSaveMode } from '../../components/transactions/txnSaveMode';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  CHEQUE_STATUSES,
  receivedChequeApi,
  type ReceivedChequeLookup,
} from '../../services/receivedChequeService';
import '../../styles/chit-group-entry.css';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/legal-entry.css';
import '../../styles/master-crud.css';
import '../../styles/member-receipt.css';
import '../../styles/receipt-entry.css';
import { DateField, EntryError, EntryRow } from '../suiteFileMasters/legalEntry';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/received-cheques-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the StatusFormValues type.
*/
type StatusFormValues = {
  status: string;
  statusDate: string;
  bankCharges: string;
};

const statusSchema = Yup.object({
  status: Yup.string()
    .required('Status is required')
    .oneOf([...CHEQUE_STATUSES], 'Select a valid status'),
  statusDate: Yup.string()
    .required('Status date is required')
    .test('not-future', 'Status date cannot be in the future', (value) =>
      !value ? true : value <= todayIso()
    ),
  bankCharges: Yup.string()
    .trim()
    .matches(/^\d*(\.\d{1,2})?$/, 'Enter a valid amount (max 2 decimals)')
    .test('max', 'Bank charges look too high', (value) => num(value) <= 99999),
});

/*
 * This function is used to define the toStatusForm type.
*/
const toStatusForm = (data: ReceivedChequeLookup | null): StatusFormValues => ({
  status: data?.status || 'Deposited',
  statusDate: data?.statusDate || data?.depositedDate || todayIso(),
  bankCharges: String(data?.bankCharges ?? 0),
});

/*
 * This function is used to define the ReceivedChequeFormPage type.
*/
export default function ReceivedChequeFormPage() {
  const navigate = useNavigate();
  const saveMode = useTxnSaveMode();
  const [searchParams] = useSearchParams();

  const [branches, setBranches] = useState<BranchRecord[]>([]);
  const [branchId, setBranchId] = useState(searchParams.get('branchId') || '');
  const [chequeNumber, setChequeNumber] = useState(searchParams.get('chequeNumber') || '');
  const [searchErrors, setSearchErrors] = useState<{ branchId?: string; chequeNumber?: string }>({});
  const [lookup, setLookup] = useState<ReceivedChequeLookup | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [loading, setLoading] = useState(
    Boolean(searchParams.get('branchId') && searchParams.get('chequeNumber')?.trim())
  );
  const [confirmPrev, setConfirmPrev] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleView = useCallback(async (selectedBranch: string, rawCheque: string) => {
    const selectedCheque = rawCheque.trim();
    const nextErrors: { branchId?: string; chequeNumber?: string } = {};
    if (!selectedBranch) nextErrors.branchId = 'Branch is required';
    if (!selectedCheque) nextErrors.chequeNumber = 'Cheque number is required';
    setSearchErrors(nextErrors);
    setLookupError(null);
    if (Object.keys(nextErrors).length) return;

    setLoading(true);
    try {
      const data = await receivedChequeApi.lookup(Number(selectedBranch), selectedCheque);
      setBranchId(String(data.branchId));
      setChequeNumber(data.chequeNumber);
      setLookup(data);
    } catch (err: unknown) {
      setLookup(null);
      setLookupError(getApiMessage(err, 'Unable to load cheque details.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void branchApi
      .list({ page: 1, pageSize: 200 })
      .then((result) => {
        setBranches(result.data);
        if (result.data.length === 1) {
          setBranchId((current) => current || String(result.data[0].branchID));
        }
      })
      .catch(() => setBranches([]));
  }, []);

  useEffect(() => {
    const initialBranch = searchParams.get('branchId');
    const initialCheque = searchParams.get('chequeNumber')?.trim();
    if (!initialBranch || !initialCheque) return;
    let cancelled = false;
    receivedChequeApi
      .lookup(Number(initialBranch), initialCheque)
      .then((data) => {
        if (cancelled) return;
        setBranchId(String(data.branchId));
        setChequeNumber(data.chequeNumber);
        setLookup(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLookupError(getApiMessage(err, 'Unable to load cheque details.'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const reload = async (data: ReceivedChequeLookup) => {
    const fresh = await receivedChequeApi.lookup(data.branchId, data.chequeNumber);
    setLookup(fresh);
  };

  const handleUpdate = async (
    values: StatusFormValues,
    helpers: FormikHelpers<StatusFormValues>
  ) => {
    if (!lookup) return;
    helpers.setStatus(null);
    const mode = saveMode.take();
    try {
      await receivedChequeApi.update({
        branchId: lookup.branchId,
        chequeNumber: lookup.chequeNumber,
        status: values.status,
        statusDate: values.statusDate,
        bankCharges: num(values.bankCharges),
      });
      if (mode === 'print') window.print();
      navigate(LIST_PATH, {
        state: { flash: `Cheque ${lookup.chequeNumber} marked as ${values.status}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to update cheque.'));
    } finally {
      helpers.setSubmitting(false);
    }
  };

  const handleSetPrev = async () => {
    if (!lookup) return;
    setBusy(true);
    try {
      await receivedChequeApi.setPrev({
        branchId: lookup.branchId,
        chequeNumber: lookup.chequeNumber,
      });
      notifySuccess(`Cheque ${lookup.chequeNumber} set back to ${lookup.prevStatus || 'Pending'}.`);
      setConfirmPrev(false);
      await reload(lookup);
    } catch (err: unknown) {
      notifyError('Set to previous failed', getApiMessage(err, 'Unable to set previous position.'));
    } finally {
      setBusy(false);
    }
  };

  const lineTotals = (lookup?.lines ?? []).reduce(
    (sum, line) => ({
      subscription: sum.subscription + Number(line.subscription || 0),
      others: sum.others + Number(line.others || 0),
      total: sum.total + Number(line.totalAmount || 0),
    }),
    { subscription: 0, others: 0, total: 0 }
  );

  const lookupForm = (
    <form
      noValidate
      className="rc-cheque-lookup"
      onSubmit={(event) => {
        event.preventDefault();
        void handleView(branchId, chequeNumber);
      }}
    >
      <EntryRow label="Branch Name" required>
        <select
          value={branchId}
          aria-label="Branch Name"
          onChange={(event) => {
            setBranchId(event.target.value);
            setLookup(null);
            setSearchErrors((current) => ({ ...current, branchId: undefined }));
          }}
        >
          <option value="">Select branch</option>
          {branches.map((branch) => (
            <option key={branch.branchID} value={String(branch.branchID)}>
              {branch.branchName}
            </option>
          ))}
        </select>
        {searchErrors.branchId ? <div className="gr-field-error">{searchErrors.branchId}</div> : null}
      </EntryRow>
      <EntryRow label="Cheque No" required>
        <input
          value={chequeNumber}
          maxLength={20}
          aria-label="Cheque No"
          onChange={(event) => {
            setChequeNumber(event.target.value.replace(/[^A-Za-z0-9/-]/g, ''));
            setSearchErrors((current) => ({ ...current, chequeNumber: undefined }));
          }}
        />
        {searchErrors.chequeNumber ? (
          <div className="gr-field-error">{searchErrors.chequeNumber}</div>
        ) : null}
      </EntryRow>
      <button type="submit" className="cg-view-btn" disabled={loading}>
        <Search size={14} />
        {loading ? 'Loading…' : 'View'}
      </button>
    </form>
  );

  return (
    <div className="cg-entry-page legal-entry-page receipt-entry-page">
      <div className="entry-titlebar">
        <h2 className="cg-entry-title">
          <span className="cg-entry-title-line" aria-hidden="true" />
          <Landmark size={18} aria-hidden="true" />
          <span>Cheque Management</span>
          <span className="cg-entry-title-line cg-entry-title-line--right" aria-hidden="true" />
        </h2>
        {lookup?.chequeNumber ? (
          <div className="entry-unique-code" aria-live="polite">
            <span className="entry-unique-code-label">Cheque No</span>
            <strong className="entry-unique-code-value">{lookup.chequeNumber}</strong>
          </div>
        ) : null}
      </div>

      {lookupError ? <div className="cg-entry-alert">{lookupError}</div> : null}

      <div className="rc-entry-layout rc-entry-layout--single">
        <div className="rc-entry-main">
          <section>
            <h3 className="cg-entry-section-head">
              <Search size={15} aria-hidden="true" />
              Cheque Management
            </h3>
            {lookupForm}
          </section>

          {loading && !lookup ? (
            <div className="legal-entry-state">
              <LoadingSpinner label="Loading cheque…" size="sm" />
            </div>
          ) : null}

          {lookup ? (
            <Formik
              initialValues={toStatusForm(lookup)}
              enableReinitialize
              validationSchema={statusSchema}
              onSubmit={handleUpdate}
            >
              {({ isSubmitting, status, setFieldValue, submitForm }) => (
                <Form className="cg-entry-form" noValidate>
                  {status ? <div className="cg-entry-alert">{status}</div> : null}
                  <section>
                    <h3 className="cg-entry-section-head">
                      <ReceiptText size={15} aria-hidden="true" />
                      Receipt Details
                    </h3>
                    <div className="rc-cheque-details">
                      <div className="rc-refund-line">
                        <span>Cheque No</span>
                        <strong>{lookup.chequeNumber}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Cheque Date</span>
                        <strong>{formatDate(lookup.chequeDate)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Bank</span>
                        <strong>{lookup.chequeBank || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Place</span>
                        <strong>{lookup.chequePlace || '—'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Status</span>
                        <strong>{lookup.status || 'Pending'}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Deposited Date</span>
                        <strong>{formatDate(lookup.depositedDate)}</strong>
                      </div>
                      <div className="rc-refund-line">
                        <span>Chq Total</span>
                        <strong>{money(lookup.amount)}</strong>
                      </div>
                    </div>
                    <div className="cg-table-wrap rc-lines-wrap">
                      <table className="cg-table enr-table rc-lines-table">
                        <thead>
                          <tr>
                            <th className="is-center">S.No</th>
                            <th>Date</th>
                            <th>Rect.No</th>
                            <th>Chit Ref.</th>
                            <th className="is-num">Subscription</th>
                            <th className="is-num">Others</th>
                            <th className="is-num">Total Amount</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lookup.lines.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="cg-table-state">
                                No receipts found for this cheque.
                              </td>
                            </tr>
                          ) : (
                            lookup.lines.map((line, index) => (
                              <tr key={line.receiptId}>
                                <td className="is-center">{index + 1}</td>
                                <td>{formatDate(line.receiptDate)}</td>
                                <td className="fw-semibold">{line.receiptNo || '—'}</td>
                                <td>{line.chitRef || '—'}</td>
                                <td className="is-num">{money(line.subscription)}</td>
                                <td className="is-num">{money(line.others)}</td>
                                <td className="is-num fw-semibold">{money(line.totalAmount)}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                        {lookup.lines.length > 1 ? (
                          <tfoot>
                            <tr>
                              <th colSpan={4}>Total</th>
                              <th className="is-num">{money(lineTotals.subscription)}</th>
                              <th className="is-num">{money(lineTotals.others)}</th>
                              <th className="is-num">{money(lineTotals.total)}</th>
                            </tr>
                          </tfoot>
                        ) : null}
                      </table>
                    </div>
                  </section>

                  <section>
                    <h3 className="cg-entry-section-head">
                      <ShieldCheck size={15} aria-hidden="true" />
                      Cheque Status
                    </h3>
                    <div className="rc-status-form">
                      <div className="rc-status-row">
                        <EntryRow label="Status" required>
                          <Field as="select" name="status">
                            {CHEQUE_STATUSES.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </Field>
                          <EntryError name="status" />
                        </EntryRow>
                        <EntryRow label="Date" required>
                          <DateField name="statusDate" />
                          <EntryError name="statusDate" />
                        </EntryRow>
                      </div>
                      <EntryRow label="Bank Charges">
                        <Field name="bankCharges">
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
                              className="is-amount"
                              inputMode="decimal"
                              onChange={(event) =>
                                void setFieldValue(
                                  'bankCharges',
                                  event.target.value.replace(/[^\d.]/g, '')
                                )
                              }
                            />
                          )}
                        </Field>
                        <EntryError name="bankCharges" />
                      </EntryRow>
                    </div>
                  </section>

                  <TxnEntryActions
                    isSubmitting={isSubmitting}
                    saveLabel="Update"
                    listPath={LIST_PATH}
                    onPrint={() => window.print()}
                    saveDisabled={busy}
                    isEdit
                    saveMode={saveMode}
                    submitForm={submitForm}
                    trailing={
                      <button
                        type="button"
                        className="cg-entry-list"
                        disabled={
                          isSubmitting ||
                          busy ||
                          (!lookup.prevStatus && (lookup.status || 'Pending') === 'Pending')
                        }
                        title={`Revert to ${lookup.prevStatus || 'Pending'}`}
                        onClick={() => setConfirmPrev(true)}
                      >
                        <RotateCcw size={14} />
                        Set To Prev Position
                      </button>
                    }
                  />
                </Form>
              )}
            </Formik>
          ) : (
            <div className="cg-entry-actions">
              <div className="cg-entry-buttons">
                <TxnWhatsAppButton kind="entry" />
                <button type="button" className="cg-entry-cancel" onClick={() => navigate(LIST_PATH)}>
                  <X size={15} />
                  Cancel
                </button>
                <button type="button" className="cg-entry-list" onClick={() => navigate(LIST_PATH)}>
                  <List size={14} />
                  Go To List
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmPrev}
        title="Set To Previous Position"
        message={
          lookup
            ? `Revert cheque ${lookup.chequeNumber} from ${lookup.status || 'Pending'} back to ${lookup.prevStatus || 'Pending'}?`
            : ''
        }
        confirmLabel="Revert"
        busy={busy}
        onCancel={() => {
          if (!busy) setConfirmPrev(false);
        }}
        onConfirm={() => void handleSetPrev()}
      />
    </div>
  );
}
