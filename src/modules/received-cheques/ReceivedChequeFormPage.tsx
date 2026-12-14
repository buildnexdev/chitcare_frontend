/**
 * @author Buildnexdev <buildnexdev.in>
 * @version 0.0.1
 * @since 14/12/2026
 * @description This file contains the received cheque form page for the received cheques.
 */
import { Field, Form, Formik, type FormikHelpers } from 'formik';
import { Landmark, ReceiptText, RotateCcw, Search, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useState, type ChangeEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import * as Yup from 'yup';
import {
  MasterFieldError,
  MasterFormActions,
  MasterFormShell,
  MasterSection,
  ReqLabel,
} from '../../components/masters/MasterForm';
import { ConfirmDialog, LoadingSpinner, notifyError, notifySuccess } from '../../components/ui';
import { getApiMessage } from '../../services/apiEnvelope';
import { branchApi, type BranchRecord } from '../../services/branchService';
import {
  CHEQUE_STATUSES,
  receivedChequeApi,
  type ReceivedChequeLookup,
} from '../../services/receivedChequeService';
import '../../styles/chit-group-list.css';
import '../../styles/enrollment-list.css';
import '../../styles/member-receipt.css';
import { money, num, todayIso } from '../member-receipts/receiptFormUtils';

const LIST_PATH = '/transactions/members/received-cheques-list';

/*
 * This function is used to define the formatDate type.
*/
const formatDate = (value: string | null | undefined) =>
  value ? String(value).slice(0, 10).split('-').reverse().join('/') : '—';

/*
 * This function is used to define the statusTone type.
*/
const statusTone = (status: string | null | undefined) => {
  const key = String(status ?? '').trim() || 'Pending';
  if (key === 'Honored') return 'is-active';
  if (['Returned', 'Stopped', 'Cancelled'].includes(key)) return 'is-inactive';
  if (['Pending', 'Deposited'].includes(key)) return 'is-pending';
  return 'is-default';
};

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
    try {
      await receivedChequeApi.update({
        branchId: lookup.branchId,
        chequeNumber: lookup.chequeNumber,
        status: values.status,
        statusDate: values.statusDate,
        bankCharges: num(values.bankCharges),
      });
      navigate(LIST_PATH, {
        state: { flash: `Cheque ${lookup.chequeNumber} marked as ${values.status}.` },
      });
    } catch (err: unknown) {
      helpers.setStatus(getApiMessage(err, 'Unable to update cheque.'));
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

  return (
    <MasterFormShell
      icon={<Landmark size={18} />}
      title="Cheque Management"
      subtitle="Transactions → Members → Received Cheques"
      listPath={LIST_PATH}
    >
      <MasterSection
        icon={<Search size={15} />}
        title="Find Cheque"
        hint="Choose the branch and enter the cheque number received on member receipts."
      >
        <form
          noValidate
          className="row g-2 g-md-3 align-items-start"
          onSubmit={(event) => {
            event.preventDefault();
            void handleView(branchId, chequeNumber);
          }}
        >
          <div className="col-12 col-md-5">
            <ReqLabel required htmlFor="lookupBranch">Branch</ReqLabel>
            <select
              id="lookupBranch"
              className={`form-select${searchErrors.branchId ? ' is-invalid' : ''}`}
              value={branchId}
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
          </div>
          <div className="col-12 col-md-4">
            <ReqLabel required htmlFor="lookupCheque">Cheque No</ReqLabel>
            <input
              id="lookupCheque"
              className={`form-control${searchErrors.chequeNumber ? ' is-invalid' : ''}`}
              value={chequeNumber}
              maxLength={20}
              placeholder="e.g. 004512"
              onChange={(event) => {
                setChequeNumber(event.target.value.replace(/[^A-Za-z0-9/-]/g, ''));
                setSearchErrors((current) => ({ ...current, chequeNumber: undefined }));
              }}
            />
            {searchErrors.chequeNumber ? (
              <div className="gr-field-error">{searchErrors.chequeNumber}</div>
            ) : null}
          </div>
          <div className="col-12 col-md-3">
            <span className="form-label branch-form-label d-none d-md-block">&nbsp;</span>
            <button type="submit" className="sc-btn sc-btn--primary w-100" disabled={loading}>
              <Search size={15} />
              {loading ? 'Loading…' : 'View Cheque'}
            </button>
          </div>
          {lookupError ? (
            <div className="col-12">
              <div className="alert alert-warning py-2 mb-0 small">{lookupError}</div>
            </div>
          ) : null}
        </form>
      </MasterSection>

      {loading && !lookup ? (
        <div className="sc-section py-4 text-center">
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
          {({ values, errors, touched, setFieldValue, isSubmitting, status }) => {
            const invalid = (name: keyof StatusFormValues) =>
              touched[name] && errors[name] ? ' is-invalid' : '';

            return (
              <Form noValidate>
                <div className="rc-entry-grid">
                  <div className="rc-entry-main">
                    <MasterSection icon={<ReceiptText size={15} />} title="Receipts on this Cheque">
                      <div className="cg-table-wrap rc-lines-wrap">
                        <table className="cg-table enr-table rc-lines-table">
                          <thead>
                            <tr>
                              <th>Date</th>
                              <th>Rect. No</th>
                              <th>Chit Ref.</th>
                              <th className="is-num">Subscription</th>
                              <th className="is-num">Others</th>
                              <th className="is-num">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {lookup.lines.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="cg-table-state">
                                  No receipts found for this cheque.
                                </td>
                              </tr>
                            ) : (
                              lookup.lines.map((line) => (
                                <tr key={line.receiptId}>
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
                                <th colSpan={3}>Total</th>
                                <th className="is-num">{money(lineTotals.subscription)}</th>
                                <th className="is-num">{money(lineTotals.others)}</th>
                                <th className="is-num">{money(lineTotals.total)}</th>
                              </tr>
                            </tfoot>
                          ) : null}
                        </table>
                      </div>
                    </MasterSection>

                    <MasterSection
                      icon={<ShieldCheck size={15} />}
                      title="Update Status"
                      hint="Updating applies to every receipt paid with this cheque."
                    >
                      <div className="row g-2 g-md-3">
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="status">Status</ReqLabel>
                          <Field
                            as="select"
                            id="status"
                            name="status"
                            className={`form-select${invalid('status')}`}
                          >
                            {CHEQUE_STATUSES.map((item) => (
                              <option key={item} value={item}>
                                {item}
                              </option>
                            ))}
                          </Field>
                          <MasterFieldError name="status" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel required htmlFor="statusDate">Status Date</ReqLabel>
                          <Field
                            id="statusDate"
                            name="statusDate"
                            type="date"
                            max={todayIso()}
                            className={`form-control${invalid('statusDate')}`}
                          />
                          <MasterFieldError name="statusDate" />
                        </div>
                        <div className="col-12 col-md-4">
                          <ReqLabel htmlFor="bankCharges">Bank Charges (₹)</ReqLabel>
                          <Field
                            id="bankCharges"
                            name="bankCharges"
                            inputMode="decimal"
                            placeholder="0.00"
                            className={`form-control text-end${invalid('bankCharges')}`}
                            onChange={(event: ChangeEvent<HTMLInputElement>) =>
                              void setFieldValue(
                                'bankCharges',
                                event.target.value.replace(/[^\d.]/g, '')
                              )
                            }
                          />
                          <MasterFieldError name="bankCharges" />
                        </div>
                      </div>
                    </MasterSection>
                  </div>

                  <aside className="rc-entry-side">
                    <div className="rc-side-card">
                      <div className="rc-side-head">
                        <span className="rc-side-avatar" aria-hidden="true">
                          <Landmark size={16} />
                        </span>
                        <div>
                          <div className="rc-side-name">Cheque {lookup.chequeNumber}</div>
                          <div className="rc-side-sub">
                            {lookup.branchName || 'Branch'} · {lookup.lines.length} receipt
                            {lookup.lines.length === 1 ? '' : 's'}
                          </div>
                        </div>
                      </div>

                      <div className="rc-side-stats">
                        <div className="rc-side-stat is-blue">
                          <span>Cheque Amount</span>
                          <strong>₹{money(lookup.amount)}</strong>
                        </div>
                        <div className="rc-side-stat is-amber">
                          <span>Bank Charges</span>
                          <strong>₹{money(num(values.bankCharges))}</strong>
                        </div>
                      </div>

                      <dl className="rc-side-meta">
                        <dt>Current status</dt>
                        <dd>
                          <span className={`enr-status ${statusTone(lookup.status)}`}>
                            {lookup.status || 'Pending'}
                          </span>
                        </dd>
                        <dt>Previous status</dt>
                        <dd>{lookup.prevStatus || '—'}</dd>
                        <dt>Cheque date</dt>
                        <dd>{formatDate(lookup.chequeDate)}</dd>
                        <dt>Bank / Place</dt>
                        <dd>
                          {[lookup.chequeBank, lookup.chequePlace].filter(Boolean).join(', ') || '—'}
                        </dd>
                        <dt>Deposited on</dt>
                        <dd>{formatDate(lookup.depositedDate)}</dd>
                        <dt>Status date</dt>
                        <dd>{formatDate(lookup.statusDate)}</dd>
                      </dl>
                    </div>
                  </aside>
                </div>

                <MasterFormActions
                  submitting={isSubmitting || busy}
                  status={status}
                  saveLabel="Update Status"
                  onCancel={() => navigate(LIST_PATH)}
                  extra={
                    <button
                      type="button"
                      className="sc-btn sc-btn--soft-primary me-auto"
                      disabled={
                        isSubmitting || busy || (!lookup.prevStatus && (lookup.status || 'Pending') === 'Pending')
                      }
                      title={`Revert to ${lookup.prevStatus || 'Pending'}`}
                      onClick={() => setConfirmPrev(true)}
                    >
                      <RotateCcw size={15} />
                      Set To Previous Status
                    </button>
                  }
                />
              </Form>
            );
          }}
        </Formik>
      ) : null}

      <ConfirmDialog
        open={confirmPrev}
        title="Set To Previous Status"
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
    </MasterFormShell>
  );
}
